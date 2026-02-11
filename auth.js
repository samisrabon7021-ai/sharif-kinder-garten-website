// Auth System - Login, Registration with Supabase
const ADMIN_PHONE = '01684761537';
const DEFAULT_ADMIN_PASSWORD = 'admin123';

// Store loaded form fields globally for registration
let _regFormFields = [];

(function() {
    // Check if user is logged in and update navbar
    function updateNavbar() {
        const currentUser = JSON.parse(localStorage.getItem('skg_currentUser') || 'null');
        const loginBtns = document.querySelectorAll('.login-btn');
        
        loginBtns.forEach(btn => {
            if (currentUser) {
                btn.textContent = '👤 ' + currentUser.name;
                btn.href = 'dashboard.html';
                if (btn.id === 'logoutBtn') {
                    btn.textContent = '🚪 Logout';
                    btn.href = '#';
                }
            }
        });
    }
    updateNavbar();

    // Tab switching
    const authTabs = document.querySelectorAll('.auth-tab');
    const switchTabs = document.querySelectorAll('.switch-tab');

    function switchToTab(tabName) {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const successMessage = document.getElementById('successMessage');
        
        if (!loginForm || !registerForm) return;

        loginForm.classList.add('hidden');
        registerForm.classList.add('hidden');
        if (successMessage) successMessage.classList.add('hidden');

        authTabs.forEach(t => t.classList.remove('active'));

        if (tabName === 'login') {
            loginForm.classList.remove('hidden');
            authTabs[0].classList.add('active');
        } else if (tabName === 'register') {
            registerForm.classList.remove('hidden');
            authTabs[1].classList.add('active');
        }
    }

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => switchToTab(tab.dataset.tab));
    });

    switchTabs.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            switchToTab(link.dataset.tab);
        });
    });

    // ==================== DYNAMIC FORM RENDERING ====================

    async function loadAndRenderFormFields() {
        const container = document.getElementById('dynamicFormFields');
        if (!container) return;

        try {
            const { data, error } = await db.from('form_fields').select('*').order('sort_order', { ascending: true });
            if (error) throw error;
            _regFormFields = (data || []).filter(f => f.is_visible);
        } catch (e) {
            console.error('Failed to load form fields:', e);
            _regFormFields = [];
        }

        if (_regFormFields.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:#dc2626;padding:20px;">ফর্ম ফিল্ড লোড করতে সমস্যা হয়েছে।</p>';
            return;
        }

        const parentFields = _regFormFields.filter(f => f.field_group === 'parent');
        const studentFields = _regFormFields.filter(f => f.field_group === 'student');

        let html = '';

        if (parentFields.length > 0) {
            html += '<fieldset class="form-fieldset"><legend>অভিভাবকের তথ্য</legend>';
            html += buildFieldsHTML(parentFields);
            html += '</fieldset>';
        }

        if (studentFields.length > 0) {
            html += '<fieldset class="form-fieldset"><legend>ছাত্র/ছাত্রীর তথ্য</legend>';
            html += buildFieldsHTML(studentFields);
            html += '</fieldset>';
        }

        container.innerHTML = html;

        // Setup image preview handlers
        container.querySelectorAll('input[type="file"]').forEach(input => {
            input.addEventListener('change', function() {
                const preview = this.parentElement.querySelector('.img-preview');
                if (this.files && this.files[0] && preview) {
                    const reader = new FileReader();
                    reader.onload = e => {
                        preview.src = e.target.result;
                        preview.style.display = 'block';
                    };
                    reader.readAsDataURL(this.files[0]);
                }
            });
        });

        // Handle #register for logged-in parents
        const currentUser = JSON.parse(localStorage.getItem('skg_currentUser') || 'null');
        if (window.location.hash === '#register' && currentUser && currentUser.role === 'parent') {
            // Hide password fieldset
            const pwFieldset = document.getElementById('passwordFieldset');
            if (pwFieldset) {
                pwFieldset.style.display = 'none';
                const pwInput = document.getElementById('regPassword');
                const pwConfirm = document.getElementById('regPasswordConfirm');
                if (pwInput) pwInput.removeAttribute('required');
                if (pwConfirm) pwConfirm.removeAttribute('required');
            }
            // Fetch existing parent record and pre-fill ALL parent fields
            try {
                const { data: parentRec } = await db.from('students').select('*').eq('parent_phone', currentUser.phone).limit(1);
                if (parentRec && parentRec.length > 0) {
                    const rec = parentRec[0];
                    // Pre-fill all parent group fields from existing record
                    const parentFieldKeys = _regFormFields.filter(f => f.field_group === 'parent').map(f => f.field_key);
                    parentFieldKeys.forEach(key => {
                        const el = document.getElementById('field_' + key);
                        if (el && rec[key]) {
                            el.value = rec[key];
                            if (key === 'parent_phone') el.readOnly = true;
                        }
                    });
                }
            } catch (e) {
                console.error('Error pre-filling parent info:', e);
                // Fallback: at least fill name and phone
                const phoneEl = document.getElementById('field_parent_phone');
                const nameEl = document.getElementById('field_parent_name');
                if (phoneEl && currentUser.phone) { phoneEl.value = currentUser.phone; phoneEl.readOnly = true; }
                if (nameEl && currentUser.name) nameEl.value = currentUser.name;
            }
        }
    }

    function buildFieldsHTML(fields) {
        let html = '';
        let rowOpen = false;
        let rowCount = 0;

        fields.forEach((f, i) => {
            const isWide = f.field_type === 'textarea' || f.field_type === 'image';
            const req = f.is_required ? ' *' : '';
            const reqAttr = f.is_required ? ' required' : '';
            const fieldId = 'field_' + f.field_key;

            if (isWide) {
                if (rowOpen) { html += '</div>'; rowOpen = false; rowCount = 0; }
                html += '<div class="form-group">';
                html += buildSingleField(f, fieldId, req, reqAttr);
                html += '</div>';
            } else {
                if (!rowOpen) { html += '<div class="form-row">'; rowOpen = true; rowCount = 0; }
                html += '<div class="form-group">';
                html += buildSingleField(f, fieldId, req, reqAttr);
                html += '</div>';
                rowCount++;
                if (rowCount >= 2) { html += '</div>'; rowOpen = false; rowCount = 0; }
            }
        });

        if (rowOpen) html += '</div>';
        return html;
    }

    function buildSingleField(f, fieldId, req, reqAttr) {
        let html = `<label for="${fieldId}">${f.label}${req}</label>`;
        const opts = Array.isArray(f.options) ? f.options : [];

        switch (f.field_type) {
            case 'select':
                html += `<select id="${fieldId}"${reqAttr}><option value="">নির্বাচন করুন</option>`;
                opts.forEach(o => { html += `<option value="${o}">${o}</option>`; });
                html += '</select>';
                break;
            case 'textarea':
                html += `<textarea id="${fieldId}" rows="2" placeholder="${f.placeholder || ''}"${reqAttr}></textarea>`;
                break;
            case 'image':
                html += `<div style="border:2px dashed #cbd5e1;border-radius:8px;padding:16px;text-align:center;cursor:pointer;position:relative;" onclick="this.querySelector('input').click()">`;
                html += `<img class="img-preview" src="" alt="" style="display:none;max-width:120px;max-height:120px;border-radius:8px;margin:0 auto 8px;object-fit:cover;">`;
                html += `<p style="color:#94a3b8;font-size:0.85rem;margin:0;">📷 ছবি আপলোড করুন</p>`;
                html += `<input type="file" id="${fieldId}" accept="image/*" style="display:none;"${reqAttr}>`;
                html += `</div>`;
                break;
            default:
                html += `<input type="${f.field_type}" id="${fieldId}" placeholder="${f.placeholder || ''}"${reqAttr}>`;
        }
        return html;
    }

    // Load form fields on page load
    loadAndRenderFormFields();

    // Auto-switch to register tab if URL has #register
    if (window.location.hash === '#register') {
        switchToTab('register');
    }

    // ==================== LOGIN ====================

    const loginFormEl = document.getElementById('loginFormEl');
    if (loginFormEl) {
        loginFormEl.addEventListener('submit', async function(e) {
            e.preventDefault();
            const phone = document.getElementById('loginPhone').value.trim();
            const password = document.getElementById('loginPassword').value;

            const submitBtn = loginFormEl.querySelector('.auth-submit');
            submitBtn.textContent = 'লগইন হচ্ছে...';
            submitBtn.disabled = true;

            // Check admin login
            if (phone === ADMIN_PHONE) {
                let adminPass = DEFAULT_ADMIN_PASSWORD;
                try {
                    const { data: passRow } = await db.from('site_content').select('content').eq('id', 'admin_password').limit(1);
                    if (passRow && passRow.length > 0 && passRow[0].content) {
                        adminPass = passRow[0].content;
                    }
                } catch(e) { console.error('Password fetch error:', e); }

                if (password === adminPass) {
                    localStorage.setItem('skg_currentUser', JSON.stringify({
                        id: 'admin_001',
                        phone: ADMIN_PHONE,
                        name: 'Admin',
                        role: 'admin'
                    }));
                    window.location.href = 'dashboard.html';
                    return;
                } else {
                    alert('ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।');
                    submitBtn.textContent = 'লগইন করুন';
                    submitBtn.disabled = false;
                    return;
                }
            }

            // Check parent login from Supabase
            try {
                const { data, error } = await db
                    .from('students')
                    .select('*')
                    .eq('parent_phone', phone)
                    .eq('password', password)
                    .limit(1);

                if (error) throw error;

                if (data && data.length > 0) {
                    const student = data[0];
                    localStorage.setItem('skg_currentUser', JSON.stringify({
                        id: student.id,
                        phone: student.parent_phone,
                        name: student.parent_name,
                        role: 'parent'
                    }));
                    window.location.href = 'dashboard.html';
                } else {
                    alert('ভুল ফোন নম্বর বা পাসওয়ার্ড! আবার চেষ্টা করুন।');
                    submitBtn.textContent = 'লগইন করুন';
                    submitBtn.disabled = false;
                }
            } catch (err) {
                console.error('Login error:', err);
                alert('লগইন করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ চেক করুন।');
                submitBtn.textContent = 'লগইন করুন';
                submitBtn.disabled = false;
            }
        });
    }

    // ==================== REGISTRATION ====================

    const registerFormEl = document.getElementById('registerFormEl');
    if (registerFormEl) {
        registerFormEl.addEventListener('submit', async function(e) {
            e.preventDefault();

            const loggedInUser = JSON.parse(localStorage.getItem('skg_currentUser') || 'null');
            const isAddingChild = loggedInUser && loggedInUser.role === 'parent' && window.location.hash === '#register';

            let password = '';
            if (!isAddingChild) {
                password = document.getElementById('regPassword').value;
                const confirmPassword = document.getElementById('regPasswordConfirm').value;

                if (password !== confirmPassword) {
                    alert('পাসওয়ার্ড মিলছে না! আবার চেষ্টা করুন।');
                    return;
                }

                if (password.length < 6) {
                    alert('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
                    return;
                }
            }

            // Collect all dynamic field values
            const newStudent = { password: password, user_role: 'parent' };
            let imageFile = null;
            let imageFieldKey = null;

            for (const f of _regFormFields) {
                const el = document.getElementById('field_' + f.field_key);
                if (!el) continue;

                if (f.field_type === 'image') {
                    if (el.files && el.files[0]) {
                        imageFile = el.files[0];
                        imageFieldKey = f.field_key;
                    }
                } else {
                    const val = el.value.trim();
                    if (val) newStudent[f.field_key] = val;
                    else newStudent[f.field_key] = null;
                }
            }

            const phone = newStudent.parent_phone;
            if (!phone) {
                alert('ফোন নম্বর আবশ্যক!');
                return;
            }

            const submitBtn = registerFormEl.querySelector('.auth-submit');
            submitBtn.textContent = 'নিবন্ধন হচ্ছে...';
            submitBtn.disabled = true;

            try {
                if (!isAddingChild) {
                    const { data: existing } = await db
                        .from('students')
                        .select('id')
                        .eq('parent_phone', phone)
                        .limit(1);

                    if (existing && existing.length > 0) {
                        alert('এই ফোন নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে!');
                        submitBtn.textContent = 'নিবন্ধন করুন';
                        submitBtn.disabled = false;
                        return;
                    }
                } else {
                    const { data: existingRec } = await db
                        .from('students')
                        .select('password')
                        .eq('parent_phone', phone)
                        .limit(1);
                    if (existingRec && existingRec.length > 0) {
                        newStudent.password = existingRec[0].password;
                    }
                }

                // Upload image if present
                if (imageFile && imageFieldKey) {
                    try {
                        const fileName = Date.now() + '_' + imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '');
                        const { data: uploadData, error: uploadErr } = await db.storage
                            .from('student-photos')
                            .upload(fileName, imageFile);
                        if (uploadErr) throw uploadErr;
                        const { data: urlData } = db.storage.from('student-photos').getPublicUrl(fileName);
                        newStudent[imageFieldKey] = urlData.publicUrl;
                    } catch (imgErr) {
                        console.error('Image upload error:', imgErr);
                    }
                }

                const { data, error } = await db
                    .from('students')
                    .insert([newStudent])
                    .select();

                if (error) throw error;

                // If adding another child, redirect back to dashboard
                if (isAddingChild) {
                    alert('✅ সন্তানের তথ্য সফলভাবে যোগ করা হয়েছে!');
                    window.location.href = 'dashboard.html';
                    return;
                }

                // Auto login
                localStorage.setItem('skg_currentUser', JSON.stringify({
                    id: data[0].id,
                    phone: phone,
                    name: newStudent.parent_name || '',
                    role: 'parent'
                }));

                // Show success
                const loginForm = document.getElementById('loginForm');
                const registerForm = document.getElementById('registerForm');
                const successMessage = document.getElementById('successMessage');
                const successDetails = document.getElementById('successDetails');

                if (loginForm) loginForm.classList.add('hidden');
                if (registerForm) registerForm.classList.add('hidden');
                if (successMessage) successMessage.classList.remove('hidden');

                document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));

                if (successDetails) {
                    successDetails.innerHTML = `
                        <div class="detail-row"><strong>ছাত্র/ছাত্রীর নাম:</strong> ${newStudent.student_name || '-'}</div>
                        <div class="detail-row"><strong>শ্রেণি:</strong> ${newStudent.student_class || '-'}</div>
                        <div class="detail-row"><strong>অভিভাবক:</strong> ${newStudent.parent_name || '-'}</div>
                        <div class="detail-row"><strong>ফোন:</strong> ${newStudent.parent_phone || '-'}</div>
                    `;
                }
            } catch (err) {
                console.error('Registration error:', err);
                alert('নিবন্ধন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।\n' + (err.message || ''));
                submitBtn.textContent = 'নিবন্ধন করুন';
                submitBtn.disabled = false;
            }
        });
    }
})();

// Logout function (global)
function logout() {
    localStorage.removeItem('skg_currentUser');
    window.location.href = 'login.html';
}
