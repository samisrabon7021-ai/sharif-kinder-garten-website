// Dashboard Logic with Supabase - Optimized
(async function() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    const errorBanner = document.getElementById('errorBanner');
    const errorMsg = document.getElementById('errorMsg');

    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('skg_currentUser') || 'null');
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Welcome message
    const welcomeMsg = document.getElementById('welcomeMsg');
    if (welcomeMsg) {
        const hour = new Date().getHours();
        let greeting = 'শুভ সন্ধ্যা';
        if (hour < 12) greeting = 'শুভ সকাল';
        else if (hour < 17) greeting = 'শুভ দুপুর';
        welcomeMsg.textContent = greeting + ', ' + currentUser.name + '!';
    }

    // Show role-specific buttons
    const addStudentBtn = document.getElementById('addStudentBtn');
    const adminPanelBtn = document.getElementById('adminPanelBtn');
    if (currentUser.role === 'parent' && addStudentBtn) {
        addStudentBtn.style.display = 'inline-block';
        addStudentBtn.href = 'login.html#register';
    }
    if (currentUser.role === 'admin' && adminPanelBtn) {
        adminPanelBtn.style.display = 'inline-block';
    }

    // Fetch students from Supabase
    let students = [];
    let fetchError = false;
    try {
        let query = db.from('students').select('*').order('created_at', { ascending: false });

        if (currentUser.role === 'parent') {
            query = query.eq('parent_phone', currentUser.phone);
        }

        const { data, error } = await query;
        if (error) throw error;
        students = data || [];
    } catch (err) {
        console.error('Error fetching students:', err);
        fetchError = true;
        students = [];
        if (errorBanner && errorMsg) {
            errorMsg.textContent = 'তথ্য লোড করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ চেক করুন।';
            errorBanner.classList.remove('hidden');
        }
    }

    // Hide loading
    if (loadingOverlay) loadingOverlay.classList.add('hidden');

    // Update Stats
    const totalStudentsEl = document.getElementById('totalStudents');
    const totalParentsEl = document.getElementById('totalParents');
    const todayRegEl = document.getElementById('todayRegistrations');
    const totalBadge = document.getElementById('totalBadge');

    const labelStudents = document.getElementById('labelStudents');
    const labelParents = document.getElementById('labelParents');
    const labelToday = document.getElementById('labelToday');
    const labelClasses = document.getElementById('labelClasses');
    const totalClassesEl = document.getElementById('totalClasses');

    if (currentUser.role === 'admin') {
        if (totalStudentsEl) totalStudentsEl.textContent = toBanglaNum(students.length);
        const uniqueParents = new Set(students.map(s => s.parent_phone));
        if (totalParentsEl) totalParentsEl.textContent = toBanglaNum(uniqueParents.size);
        
        const today = new Date().toISOString().split('T')[0];
        const todayCount = students.filter(s => s.created_at && s.created_at.startsWith(today)).length;
        if (todayRegEl) todayRegEl.textContent = toBanglaNum(todayCount);
        if (totalBadge) totalBadge.textContent = toBanglaNum(students.length);
    } else {
        // Parent view - show child-relevant stats
        if (labelStudents) labelStudents.textContent = 'আমার সন্তান';
        if (totalStudentsEl) totalStudentsEl.textContent = toBanglaNum(students.length);

        // Show unique classes of their children
        const childClasses = [...new Set(students.map(s => s.student_class).filter(Boolean))];
        if (labelParents) labelParents.textContent = 'শ্রেণি';
        if (totalParentsEl) totalParentsEl.textContent = childClasses.length > 0 ? childClasses.join(', ') : '-';

        // Show registration date of first child
        if (labelToday) labelToday.textContent = 'নিবন্ধনের তারিখ';
        if (todayRegEl) {
            const firstDate = students.length > 0 && students[students.length - 1].created_at
                ? new Date(students[students.length - 1].created_at).toLocaleDateString('bn-BD')
                : '-';
            todayRegEl.textContent = firstDate;
            todayRegEl.style.fontSize = '1.2rem';
        }

        // Show parent phone
        if (labelClasses) labelClasses.textContent = 'ফোন নম্বর';
        if (totalClassesEl) {
            totalClassesEl.textContent = currentUser.phone || '-';
            totalClassesEl.style.fontSize = '1.2rem';
        }
    }

    // Sections
    const myProfileSection = document.getElementById('myProfileSection');
    const parentInfoSection = document.getElementById('parentInfoSection');
    const allStudentsSection = document.getElementById('allStudentsSection');

    if (currentUser.role === 'parent') {
        // Parent View
        if (myProfileSection) {
            myProfileSection.classList.remove('hidden');
            const myProfile = document.getElementById('myProfile');
            
            if (students.length > 0) {
                myProfile.innerHTML = students.map(s => `
                    <div class="profile-card">
                        <div class="profile-avatar">${s.student_gender === 'মেয়ে' ? '👧' : '👦'}</div>
                        <div class="profile-info">
                            <h4>${s.student_name}</h4>
                            <div class="profile-details">
                                <span><strong>📚 শ্রেণি:</strong> ${s.student_class}</span>
                                <span><strong>🎂 জন্ম তারিখ:</strong> ${formatDate(s.student_dob)}</span>
                                <span><strong>🩸 রক্তের গ্রুপ:</strong> ${s.student_blood || 'উল্লেখ নেই'}</span>
                                <span><strong>⚧ লিঙ্গ:</strong> ${s.student_gender}</span>
                            </div>
                        </div>
                    </div>
                `).join('');
            } else {
                myProfile.innerHTML = '<p class="no-data">কোনো প্রোফাইল পাওয়া যায়নি। নতুন ছাত্র যোগ করতে উপরের বাটনে ক্লিক করুন।</p>';
            }
        }

        // Parent Info Card
        if (parentInfoSection && students.length > 0) {
            parentInfoSection.classList.remove('hidden');
            const parentInfo = document.getElementById('parentInfo');
            const s = students[0];
            parentInfo.innerHTML = `
                <div class="parent-info-grid">
                    <div class="parent-info-item">
                        <span class="info-label">নাম</span>
                        <span class="info-value">${s.parent_name}</span>
                    </div>
                    <div class="parent-info-item">
                        <span class="info-label">সম্পর্ক</span>
                        <span class="info-value">${s.parent_relation}</span>
                    </div>
                    <div class="parent-info-item">
                        <span class="info-label">ফোন</span>
                        <span class="info-value"><a href="tel:${s.parent_phone}">${s.parent_phone}</a></span>
                    </div>
                    <div class="parent-info-item">
                        <span class="info-label">ইমেইল</span>
                        <span class="info-value">${s.parent_email || 'উল্লেখ নেই'}</span>
                    </div>
                    <div class="parent-info-item full-width">
                        <span class="info-label">ঠিকানা</span>
                        <span class="info-value">${s.parent_address}</span>
                    </div>
                </div>
            `;
        }

        if (allStudentsSection) allStudentsSection.classList.add('hidden');
    } else {
        // Admin View
        if (myProfileSection) myProfileSection.classList.add('hidden');
        if (parentInfoSection) parentInfoSection.classList.add('hidden');
        if (allStudentsSection) allStudentsSection.classList.remove('hidden');
        renderTable(students);
    }

    // Render students table
    function renderTable(data) {
        const tbody = document.getElementById('studentsTableBody');
        const noDataMsg = document.getElementById('noDataMsg');
        const table = document.getElementById('studentsTable');
        const showingCount = document.getElementById('showingCount');
        const tableFooter = document.getElementById('tableFooter');

        if (!tbody) return;

        if (data.length === 0) {
            if (table) table.style.display = 'none';
            if (noDataMsg) noDataMsg.classList.remove('hidden');
            if (tableFooter) tableFooter.style.display = 'none';
            return;
        }

        if (table) table.style.display = 'table';
        if (noDataMsg) noDataMsg.classList.add('hidden');
        if (tableFooter) tableFooter.style.display = 'block';
        if (showingCount) showingCount.textContent = `মোট ${toBanglaNum(data.length)}টি ফলাফল দেখানো হচ্ছে (সর্বমোট ${toBanglaNum(students.length)}টি)`;

        tbody.innerHTML = data.map((s, i) => {
            const photoHtml = s.student_photo
                ? `<img src="${s.student_photo}" alt="${s.student_name}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid ${s.student_gender === 'মেয়ে' ? '#fce7f3' : '#dbeafe'};">`
                : `<div style="width:36px;height:36px;border-radius:50%;background:${s.student_gender === 'মেয়ে' ? '#fce7f3' : '#dbeafe'};display:flex;align-items:center;justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${s.student_gender === 'মেয়ে' ? '#db2777' : '#2563eb'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>`;
            return `
            <tr>
                <td>${toBanglaNum(i + 1)}</td>
                <td>${photoHtml}</td>
                <td><strong>${s.student_name}</strong></td>
                <td><span class="class-badge">${s.student_class}</span></td>
                <td>${s.student_gender}</td>
                <td>${s.parent_name}<br><small class="text-muted">(${s.parent_relation})</small></td>
                <td><a href="tel:${s.parent_phone}" class="phone-link">${s.parent_phone}</a></td>
                <td>${s.parent_email ? '<a href="mailto:' + s.parent_email + '">' + s.parent_email + '</a>' : '<span class="text-muted">-</span>'}</td>
                <td>${formatDate(s.created_at)}</td>
                <td class="action-cell">
                    <button class="btn-action btn-view" onclick="viewStudent('${s.id}')" title="বিস্তারিত দেখুন">দেখুন</button>
                    <button class="btn-action btn-delete" onclick="deleteStudent('${s.id}')" title="মুছে ফেলুন">মুছুন</button>
                </td>
            </tr>
        `}).join('');
    }

    // Search & Filter
    const searchInput = document.getElementById('searchInput');
    const filterClass = document.getElementById('filterClass');
    const filterGender = document.getElementById('filterGender');

    function applyFilters() {
        const query = (searchInput ? searchInput.value : '').toLowerCase();
        const classFilter = filterClass ? filterClass.value : '';
        const genderFilter = filterGender ? filterGender.value : '';

        let filtered = students;

        if (query) {
            filtered = filtered.filter(s =>
                (s.student_name || '').toLowerCase().includes(query) ||
                (s.parent_name || '').toLowerCase().includes(query) ||
                (s.parent_phone || '').includes(query) ||
                (s.parent_email || '').toLowerCase().includes(query)
            );
        }

        if (classFilter) {
            filtered = filtered.filter(s => s.student_class === classFilter);
        }

        if (genderFilter) {
            filtered = filtered.filter(s => s.student_gender === genderFilter);
        }

        renderTable(filtered);
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (filterClass) filterClass.addEventListener('change', applyFilters);
    if (filterGender) filterGender.addEventListener('change', applyFilters);

    // Format date helper (Bangla)
    function formatDate(dateStr) {
        if (!dateStr) return 'N/A';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return 'N/A';
            const bnMonths = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
            return toBanglaNum(d.getDate()) + ' ' + bnMonths[d.getMonth()] + ', ' + toBanglaNum(d.getFullYear());
        } catch (e) {
            return dateStr;
        }
    }

    // Convert number to Bangla digits
    function toBanglaNum(num) {
        const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        return String(num).replace(/[0-9]/g, d => banglaDigits[d]);
    }

    // View student detail modal
    window.viewStudent = function(id) {
        const student = students.find(s => s.id === id);
        if (!student) return;

        const modal = document.getElementById('studentModal');
        const modalBody = document.getElementById('modalBody');

        const avatarHtml = student.student_photo
            ? `<img src="${student.student_photo}" alt="${student.student_name}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:3px solid ${student.student_gender === 'মেয়ে' ? '#fce7f3' : '#dbeafe'};flex-shrink:0;">`
            : `<div class="modal-avatar" style="width:64px;height:64px;border-radius:50%;background:${student.student_gender === 'মেয়ে' ? '#fce7f3' : '#dbeafe'};display:flex;align-items:center;justify-content:center;flex-shrink:0;"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${student.student_gender === 'মেয়ে' ? '#db2777' : '#2563eb'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>`;

        modalBody.innerHTML = `
            <div class="modal-student-header">
                ${avatarHtml}
                <div>
                    <h3 class="modal-student-name">${student.student_name}</h3>
                    <span class="class-badge">${student.student_class}</span>
                </div>
            </div>
            <div class="modal-detail-grid">
                <div class="modal-section">
                    <h4>ছাত্র/ছাত্রীর তথ্য</h4>
                    <div class="detail-row"><strong>নাম:</strong> ${student.student_name}</div>
                    <div class="detail-row"><strong>শ্রেণি:</strong> ${student.student_class}</div>
                    <div class="detail-row"><strong>লিঙ্গ:</strong> ${student.student_gender}</div>
                    <div class="detail-row"><strong>জন্ম তারিখ:</strong> ${formatDate(student.student_dob)}</div>
                    <div class="detail-row"><strong>রক্তের গ্রুপ:</strong> ${student.student_blood || 'উল্লেখ নেই'}</div>
                </div>
                <div class="modal-section">
                    <h4>অভিভাবকের তথ্য</h4>
                    <div class="detail-row"><strong>নাম:</strong> ${student.parent_name}</div>
                    <div class="detail-row"><strong>সম্পর্ক:</strong> ${student.parent_relation}</div>
                    <div class="detail-row"><strong>ফোন:</strong> <a href="tel:${student.parent_phone}">${student.parent_phone}</a></div>
                    <div class="detail-row"><strong>ইমেইল:</strong> ${student.parent_email || 'উল্লেখ নেই'}</div>
                    <div class="detail-row"><strong>ঠিকানা:</strong> ${student.parent_address}</div>
                </div>
            </div>
            <div class="modal-meta">
                নিবন্ধনের তারিখ: ${formatDate(student.created_at)}
            </div>
        `;

        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    };

    window.closeModal = function() {
        document.getElementById('studentModal').classList.add('hidden');
        document.body.style.overflow = '';
    };

    // Delete student
    window.deleteStudent = async function(id) {
        if (!confirm('আপনি কি নিশ্চিত এই তথ্য মুছে ফেলতে চান? এটি আর ফেরত আনা যাবে না।')) return;

        try {
            const { error } = await db
                .from('students')
                .delete()
                .eq('id', id);

            if (error) throw error;
            
            // Remove from local array and re-render without full reload
            students = students.filter(s => s.id !== id);
            
            // Update stats
            if (totalStudentsEl) totalStudentsEl.textContent = toBanglaNum(students.length);
            const uniqueParents = new Set(students.map(s => s.parent_phone));
            if (totalParentsEl) totalParentsEl.textContent = toBanglaNum(uniqueParents.size);
            if (totalBadge) totalBadge.textContent = toBanglaNum(students.length);
            
            renderTable(students);
            alert('সফলভাবে মুছে ফেলা হয়েছে।');
        } catch (err) {
            console.error('Delete error:', err);
            alert('মুছে ফেলতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
        }
    };

    // Export CSV
    window.exportData = function() {
        if (students.length === 0) {
            alert('ডাউনলোড করার মতো কোনো তথ্য নেই।');
            return;
        }

        let csv = 'ক্রমিক,ছাত্র/ছাত্রীর নাম,শ্রেণি,লিঙ্গ,জন্ম তারিখ,রক্তের গ্রুপ,অভিভাবকের নাম,সম্পর্ক,ফোন,ইমেইল,ঠিকানা,নিবন্ধনের তারিখ\n';
        students.forEach((s, i) => {
            csv += `${i+1},"${s.student_name || ''}","${s.student_class || ''}","${s.student_gender || ''}","${s.student_dob || ''}","${s.student_blood || ''}","${s.parent_name || ''}","${s.parent_relation || ''}","${s.parent_phone || ''}","${s.parent_email || ''}","${(s.parent_address || '').replace(/"/g, '""')}","${s.created_at || ''}"\n`;
        });

        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'students_data_' + new Date().toISOString().split('T')[0] + '.csv';
        link.click();
    };

    // Refresh data
    window.refreshData = function() {
        location.reload();
    };

    // Close modal on overlay click or Escape key
    const modalOverlay = document.getElementById('studentModal');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', function(e) {
            if (e.target === modalOverlay) closeModal();
        });
    }
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const modal = document.getElementById('studentModal');
            if (modal && !modal.classList.contains('hidden')) closeModal();
        }
    });
})();
