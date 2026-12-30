import { DurableObject } from "cloudflare:workers";

const cooldown = 5 * 60 * 1000;
const maxBodySize = 20_000;
const successMessage = "Thank you! Your enquiry has been sent.";
const deliveryError = "We couldn't confirm delivery. Please wait five minutes before retrying, or email INARI directly.";
const profiles = new Map([
    ["school", "High school (Class 9–12)"],
    ["college", "College / university"],
    ["corporate", "Corporate employee"],
    ["academic", "Academic employee"],
    ["other", "Other"]
]);
const courses = new Map([
    ["n5", "N5 / 5Q — Beginner"],
    ["n4", "N4 / 4Q — Elementary"],
    ["n3", "N3 / 3Q — Intermediate"],
    ["exam", "JLPT / NAT exam prep"],
    ["unsure", "Not sure — assess my level"]
]);

export class EnquiryLimits extends DurableObject {
    async reserve(email, ip) {
        const sql = this.ctx.storage.sql;
        sql.exec("CREATE TABLE IF NOT EXISTS attempts (time INTEGER, email TEXT, ip TEXT)");

        return this.ctx.storage.transactionSync(() => {
            const now = Date.now();
            sql.exec("DELETE FROM attempts WHERE time <= ?", now - cooldown);
            const attempts = sql.exec("SELECT time, email, ip FROM attempts ORDER BY time").toArray();
            const network = attempts.filter(attempt => attempt.ip === ip);
            const previous = attempts.find(attempt => attempt.email === email);
            const blockedUntil = Math.max(
                previous ? previous.time + cooldown : 0,
                network.length >= 5 ? network[0].time + cooldown : 0,
                attempts.length >= 20 ? attempts[0].time + cooldown : 0
            );
            if (blockedUntil > now) return Math.ceil((blockedUntil - now) / 1000);

            // Reserve before contacting the relay so simultaneous requests can't send twice.
            sql.exec("INSERT INTO attempts VALUES (?, ?, ?)", now, email, ip);
            return 0;
        });
    }
}

async function readFields(request) {
    const decoder = new TextDecoder();
    let size = 0;
    let body = "";
    if (!request.body) return new URLSearchParams();
    for await (const chunk of request.body) {
        size += chunk.byteLength;
        if (size > maxBodySize) return null;
        body += decoder.decode(chunk, { stream: true });
    }
    return new URLSearchParams(body + decoder.decode());
}

async function hash(value) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function reply(request, status, message, extraHeaders = {}) {
    const headers = { "Cache-Control": "no-store", ...extraHeaders };
    if (request.headers.get("Accept")?.includes("application/json")) {
        return Response.json({ message }, { status, headers });
    }
    // Every response message is defined here and contains no visitor input.
    headers["Content-Type"] = "text/html; charset=utf-8";
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>INARI enquiry</title><p>${message}</p><p><a href="/enroll">Back to the enquiry form</a></p></html>`, { status, headers });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname !== "/api/enquiry") return env.ASSETS.fetch(request);
        if (request.method !== "POST") return reply(request, 405, "Use the enquiry form to send a message.", { Allow: "POST" });

        const origin = request.headers.get("Origin");
        if (origin && origin !== url.origin) return reply(request, 403, "Please submit from the INARI website.");
        if (request.headers.get("Content-Type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
            return reply(request, 415, "Please use the enquiry form to send a message.");
        }

        const fields = await readFields(request);
        if (!fields) return reply(request, 413, "Please shorten your enquiry and try again.");
        if (fields.get("_honey")) return reply(request, 200, successMessage);

        const name = fields.get("name")?.trim() ?? "";
        const email = fields.get("email")?.trim() ?? "";
        const phone = fields.get("phone")?.trim() ?? "";
        const message = fields.get("message")?.trim() ?? "";
        const profile = profiles.get(fields.get("profile"));
        const course = courses.get(fields.get("course"));
        if (!name || name.length > 100 || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            phone.length > 20 || !/^\d{10,15}$/.test(phone.replace(/\D/g, "")) || !profile || !course || message.length > 1500) {
            return reply(request, 400, "Please check your contact details and course selection.");
        }

        const ip = request.headers.get("CF-Connecting-IP");
        if (!ip) return reply(request, 503, "The form is unavailable. Please email or call INARI directly.");

        try {
            const [emailKey, ipKey] = await Promise.all([hash(email.toLowerCase()), hash(ip)]);
            const limits = env.ENQUIRY_LIMITS.getByName("enquiries");
            const wait = await limits.reserve(emailKey, ipKey);
            if (wait) {
                const unit = wait === 1 ? "second" : "seconds";
                return reply(request, 429, `Too many recent enquiries. Please try again in ${wait} ${unit}.`, { "Retry-After": String(wait) });
            }

            const recipient = env.FORMSUBMIT_RECIPIENT || "inariijl@gmail.com";
            const formUrl = new URL("/enroll", url).href;
            const endpoint = encodeURIComponent(recipient).replace("%40", "@");
            const response = await fetch(`https://formsubmit.co/ajax/${endpoint}`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Referer: formUrl
                },
                body: JSON.stringify({ name, email, phone, profile, course, message, _subject: "New INARI course enquiry", _template: "table", _url: formUrl }),
                redirect: "error",
                signal: AbortSignal.timeout(10_000)
            });
            if (response.ok) {
                const result = await response.json();
                if (result.success === true || result.success === "true") return reply(request, 200, successMessage);
                if (/activat/i.test(String(result.message))) {
                    return reply(request, 503, "Online enquiries are awaiting email activation. Please email or call INARI directly.");
                }
            }
        } catch {
            return reply(request, 503, deliveryError);
        }
        return reply(request, 502, deliveryError);
    }
};
