import os

def update_file(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # Meta and title
    content = content.replace(
        'Foreign language and IELTS preparation institute. Learn languages, prepare for IELTS, and build your global future.',
        'Japanese language institute. Learn Japanese, and build your global future.'
    )
    content = content.replace('Language & IELTS Institute', 'Japanese Language Institute')

    # Nav menu
    nav_old = '''                    <li class="dropdown">
                        <a href="#languages">Languages</a>
                        <ul class="dropdown-menu">
                            <li><a href="japanese.html">Japanese</a></li>
                            <li><a href="german.html">German</a></li>
                            <li><a href="french.html">French</a></li>
                            <li><a href="spanish.html">Spanish</a></li>
                        </ul>
                    </li>

                    <li><a href="ielts.html">IELTS</a></li>'''
    nav_new = '''                    <li class="dropdown">
                        <a href="#languages">Languages</a>
                        <ul class="dropdown-menu">
                            <li><a href="japanese.html">Japanese</a></li>
                        </ul>
                    </li>'''
    content = content.replace(nav_old, nav_new)
    
    # Also handle if the nav menu had slight variations
    nav_old2 = '''                    <li class="dropdown">
                        <a href="#languages">Languages</a>
                        <ul class="dropdown-menu">
                            <li><a href="japanese.html">Japanese</a></li>
                            <li><a href="german.html">German</a></li>
                            <li><a href="french.html">French</a></li>
                            <li><a href="spanish.html">Spanish</a></li>
                        </ul>
                    </li>

                    <li><a href="ielts.html">IELTS</a></li>'''
    content = content.replace(nav_old2, nav_new)

    # Footer
    content = content.replace('Foreign language education and IELTS preparation', 'Japanese language education')
    content = content.replace('<li><a href="#ielts">IELTS Preparation</a></li>', '')

    if 'index.html' in filename:
        content = content.replace('Learn Languages.', 'Learn Japanese.')
        content = content.replace('Master foreign languages and prepare for IELTS with', 'Master the Japanese language with')
        content = content.replace('<span class="stat-number">10+</span>\n                    <span class="stat-label">Languages Offered</span>', '<span class="stat-number">JLPT</span>\n                    <span class="stat-label">Levels N5-N1</span>')
        content = content.replace('foreign language education and IELTS preparation.', 'Japanese language education.')
        content = content.replace('Choose the Language You Want to Learn', 'Start Learning Japanese')
        
        # Remove other languages from index
        ger_card = '''                    <article id="language-german" class="language-card">
                        <img src="german_home.png" alt="German language course"
                            style="width: 100%; height: 200px; object-fit: cover;">
                        <div class="card-content">
                            <span>Language Course</span>
                            <h3>German</h3>
                            <p>Learn German through structured levels and practice.</p>
                            <a href="german.html">View Course</a>
                        </div>
                    </article>'''
        fre_card = '''                    <article id="language-french" class="language-card">
                        <img src="french_home.jpg" alt="French language course"
                            style="width: 100%; height: 200px; object-fit: cover;">
                        <div class="card-content">
                            <span>Language Course</span>
                            <h3>French</h3>
                            <p>Develop practical French communication skills.</p>
                            <a href="french.html">View Course</a>
                        </div>
                    </article>'''
        spa_card = '''                    <article id="language-spanish" class="language-card">
                        <img src="spain_home.png" alt="Spanish language course"
                            style="width: 100%; height: 200px; object-fit: cover;">
                        <div class="card-content">
                            <span>Language Course</span>
                            <h3>Spanish</h3>
                            <p>Build your Spanish skills from the fundamentals.</p>
                            <a href="spanish.html">View Course</a>
                        </div>
                    </article>'''
        content = content.replace(ger_card, '')
        content = content.replace(fre_card, '')
        content = content.replace(spa_card, '')
        
        # Remove IELTS section entirely using string split
        if '<!-- ==================== IELTS SECTION ==================== -->' in content:
            parts = content.split('<!-- ==================== IELTS SECTION ==================== -->')
            parts2 = parts[1].split('<!-- ==================== COURSES SECTION ==================== -->')
            content = parts[0] + '<!-- ==================== COURSES SECTION ==================== -->' + parts2[1]

        # Process steps
        content = content.replace('Select a language or IELTS program based on your goal.', 'Select a Japanese program based on your goal.')
        
        # Testimonials
        content = content.replace('IELTS Student', 'JLPT N4 Student')
        content = content.replace('German Student', 'JLPT N3 Student')
        content = content.replace('their IELTS preparation experience', 'their JLPT preparation experience')

        # CTA
        content = content.replace('find the right language or\n                        IELTS program', 'find the right Japanese\n                        program')

    if 'enroll.html' in filename:
        form_old = '''                            <select id="course" name="course">
                                <option value="">Select a course</option>
                                <option value="japanese">Japanese</option>
                                <option value="german">German</option>
                                <option value="french">French</option>
                                <option value="spanish">Spanish</option>
                                <option value="ielts">IELTS</option>
                            </select>'''
        form_new = '''                            <select id="course" name="course">
                                <option value="">Select a course</option>
                                <option value="japanese_n5">JLPT N5 (Beginner)</option>
                                <option value="japanese_n4">JLPT N4 (Pre-Intermediate)</option>
                                <option value="japanese_n3">JLPT N3 (Intermediate)</option>
                                <option value="japanese_n2">JLPT N2 (Advanced)</option>
                            </select>'''
        content = content.replace(form_old, form_new)

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(content)

update_file('c:\\Users\\Nidhish Sharma\\OneDrive\\Desktop\\Inari\\index.html')
update_file('c:\\Users\\Nidhish Sharma\\OneDrive\\Desktop\\Inari\\enroll.html')
print("Done")
