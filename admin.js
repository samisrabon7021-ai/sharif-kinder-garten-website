// Admin Panel Logic
(async function() {
    // Check admin access
    const currentUser = JSON.parse(localStorage.getItem('skg_currentUser') || 'null');
    if (!currentUser || currentUser.role !== 'admin') {
        alert('Only admins can access this page.');
        window.location.href = 'login.html';
        return;
    }

    // Data stores
    let siteContent = {};
    let blogPosts = [];
    let programs = [];
    let students = [];
    let galleryImages = [];
    let bannerSlides = [];
    let staffMembers = [];
    let noticeItems = [];
    let formFields = [];
    let currentFieldGroup = 'parent';

    const blogImages = [
        'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1588072432836-e10032774350?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=120&h=80&fit=crop',
        'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=120&h=80&fit=crop',
    ];

    // Load all data
    await loadAllData();

    // Sidebar navigation
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const panel = this.dataset.panel;
            switchPanel(panel);
        });
    });

    // Student search & filter
    const adminStudentSearch = document.getElementById('adminStudentSearch');
    const adminClassFilter = document.getElementById('adminClassFilter');
    if (adminStudentSearch) adminStudentSearch.addEventListener('input', filterStudents);
    if (adminClassFilter) adminClassFilter.addEventListener('change', filterStudents);

    // ==================== DATA LOADING ====================

    async function loadAllData() {
        console.log('loadAllData: starting...');
        try {
            // Fetch each table separately for resilience
            let contentData = [], blogData = [], programData = [], studentData = [];
            let galleryData = [], bannerData = [], staffData = [], noticesData = [];

            try {
                const res = await db.from('site_content').select('*');
                contentData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('site_content error:', e); }

            try {
                const res = await db.from('blog_posts').select('*').order('sort_order', { ascending: true });
                blogData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('blog_posts error:', e); }

            try {
                const res = await db.from('programs').select('*').order('sort_order', { ascending: true });
                programData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('programs error:', e); }

            try {
                const res = await db.from('students').select('*').order('created_at', { ascending: false });
                studentData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('students error:', e); }

            try {
                const res = await db.from('gallery').select('*').order('created_at', { ascending: false });
                galleryData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('gallery error:', e); }

            try {
                const res = await db.from('banner_slides').select('*').order('sort_order', { ascending: true });
                bannerData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('banner_slides error:', e); }

            try {
                const res = await db.from('staff_members').select('*').order('sort_order', { ascending: true });
                staffData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('staff_members error:', e); }

            try {
                const res = await db.from('notices').select('*').order('created_at', { ascending: false });
                noticesData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('notices error:', e); }

            let formFieldsData = [];
            try {
                const res = await db.from('form_fields').select('*').order('sort_order', { ascending: true });
                formFieldsData = (res.error ? [] : res.data) || [];
            } catch(e) { console.error('form_fields error:', e); }

            console.log('loadAllData: fetched', {
                content: contentData.length, blogs: blogData.length,
                programs: programData.length, students: studentData.length,
                gallery: galleryData.length, banners: bannerData.length,
                staff: staffData.length, notices: noticesData.length,
                formFields: formFieldsData.length
            });

            // Site content
            if (contentData.length > 0) {
                contentData.forEach(item => {
                    siteContent[item.id] = item;
                });
                populateGeneralForm();
                populateNoticeForm();
            }

            // Blog posts
            blogPosts = blogData;
            renderBlogTable();

            // Programs
            programs = programData;
            renderProgramTable();

            // Students
            students = studentData;
            renderStudentTable(students);

            // Gallery
            galleryImages = galleryData;
            renderGalleryGrid();

            // Banner slides
            bannerSlides = bannerData;
            renderBannerGrid();

            // Staff members
            staffMembers = staffData;
            renderStaffTable();

            // Notices
            noticeItems = noticesData;
            renderNoticesTable();

            // Form fields
            formFields = formFieldsData;
            renderFormFieldsTable('parent');

            // Overview stats
            updateOverviewStats();
            console.log('loadAllData: complete');

        } catch (err) {
            console.error('Error loading data:', err);
            showToast('Failed to load data.', true);
        }
    }

    function updateOverviewStats() {
        const ovStudents = document.getElementById('ovStudents');
        const ovBlogs = document.getElementById('ovBlogs');
        const ovPrograms = document.getElementById('ovPrograms');
        const ovContent = document.getElementById('ovContent');

        if (ovStudents) ovStudents.textContent = students.length;
        if (ovBlogs) ovBlogs.textContent = blogPosts.length;
        if (ovPrograms) ovPrograms.textContent = programs.length;
        if (ovContent) ovContent.textContent = Object.keys(siteContent).length;
    }

    // ==================== GENERAL INFO ====================

    function populateGeneralForm() {
        setVal('gen_school_name_en', getContent('school_name_en'));
        setVal('gen_school_name_bn', getContent('school_name_bn'));
        setVal('gen_phone', getContent('phone'));
        setVal('gen_email', getContent('email'));
        setVal('gen_facebook', getContent('facebook'));
        setVal('gen_google_map', getContent('google_map'));
        setVal('gen_footer_text', getContent('footer_text'));
        setVal('gen_home_welcome_title', getContent('home_welcome'));
        setVal('gen_home_welcome_sub', getExtra('home_welcome'));
        setVal('gen_about_text', getContent('about_text'));
    }

    function getContent(id) {
        return siteContent[id] ? siteContent[id].content || '' : '';
    }

    function getExtra(id) {
        return siteContent[id] ? siteContent[id].extra || '' : '';
    }

    function setVal(elId, val) {
        const el = document.getElementById(elId);
        if (el) el.value = val;
    }

    function getVal(elId) {
        const el = document.getElementById(elId);
        return el ? el.value.trim() : '';
    }

    window.saveGeneralInfo = async function() {
        const updates = [
            { id: 'school_name_en', content: getVal('gen_school_name_en') },
            { id: 'school_name_bn', content: getVal('gen_school_name_bn') },
            { id: 'phone', content: getVal('gen_phone') },
            { id: 'email', content: getVal('gen_email') },
            { id: 'facebook', content: getVal('gen_facebook') },
            { id: 'google_map', content: getVal('gen_google_map') },
            { id: 'footer_text', content: getVal('gen_footer_text') },
            { id: 'home_welcome', content: getVal('gen_home_welcome_title'), extra: getVal('gen_home_welcome_sub') },
            { id: 'about_text', content: getVal('gen_about_text') }
        ];

        try {
            for (const item of updates) {
                const updateData = { content: item.content, updated_at: new Date().toISOString() };
                if (item.extra !== undefined) updateData.extra = item.extra;

                const { error } = await db
                    .from('site_content')
                    .update(updateData)
                    .eq('id', item.id);

                if (error) throw error;

                // Update local cache
                if (siteContent[item.id]) {
                    siteContent[item.id].content = item.content;
                    if (item.extra !== undefined) siteContent[item.id].extra = item.extra;
                }
            }
            showToast('✅ General info saved successfully!');
        } catch (err) {
            console.error('Save error:', err);
            showToast('Failed to save. Please try again.', true);
        }
    };

    // ==================== NOTICE ====================

    function populateNoticeForm() {
        const notice = siteContent['notice'];
        if (notice) {
            setVal('notice_title', notice.title || '');
            setVal('notice_content', notice.content || '');
        }
    }

    window.saveNotice = async function() {
        try {
            const { error } = await db
                .from('site_content')
                .update({
                    title: getVal('notice_title'),
                    content: getVal('notice_content'),
                    updated_at: new Date().toISOString()
                })
                .eq('id', 'notice');

            if (error) throw error;
            showToast('✅ Notice saved successfully!');
        } catch (err) {
            console.error('Notice save error:', err);
            showToast('Failed to save notice.', true);
        }
    };

    // ==================== BLOG POSTS ====================

    function renderBlogTable() {
        const tbody = document.getElementById('blogTableBody');
        if (!tbody) return;

        if (blogPosts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state"><div class="empty-icon" style="font-size:2rem;margin-bottom:8px;">📝</div>No blog posts found.</td></tr>';
            return;
        }

        tbody.innerHTML = blogPosts.map((b, i) => `
            <tr>
                <td style="width:70px;"><img src="${blogImages[i % blogImages.length]}" alt="" style="width:56px;height:40px;object-fit:cover;border-radius:8px;display:block;"></td>
                <td>
                    <div style="font-weight:600;color:#1e293b;font-size:0.88rem;margin-bottom:2px;">${b.title}</div>
                    <div style="color:#94a3b8;font-size:0.75rem;max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${(b.content || '').substring(0, 80)}</div>
                </td>
                <td><span class="status-badge ${b.is_active ? 'status-active' : 'status-inactive'}">${b.is_active ? 'Active' : 'Inactive'}</span></td>
                <td style="color:#64748b;font-weight:500;">${b.sort_order || 0}</td>
                <td class="actions">
                    <button class="btn-admin" onclick="editBlog('${b.id}')" style="background:#eff6ff;color:#1e40af;border:none;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:0.78rem;margin-right:4px;">✏️ Edit</button>
                    <button class="btn-admin" onclick="deleteBlog('${b.id}')" style="background:#fef2f2;color:#dc2626;border:none;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:0.78rem;">🗑️ Delete</button>
                </td>
            </tr>
        `).join('');
    }

    window.openBlogModal = function(blog = null) {
        document.getElementById('blogEditId').value = blog ? blog.id : '';
        document.getElementById('blogModalTitle').textContent = blog ? '✏️ Edit Blog Post' : '➕ New Blog Post';
        document.getElementById('blogIcon').value = blog ? blog.icon || '' : '📰';
        document.getElementById('blogTitle').value = blog ? blog.title || '' : '';
        document.getElementById('blogContent').value = blog ? blog.content || '' : '';
        document.getElementById('blogOrder').value = blog ? blog.sort_order || 0 : blogPosts.length + 1;
        document.getElementById('blogActive').value = blog ? String(blog.is_active) : 'true';
        document.getElementById('blogModal').classList.add('show');
    };

    window.closeBlogModal = function() {
        document.getElementById('blogModal').classList.remove('show');
    };

    window.editBlog = function(id) {
        const blog = blogPosts.find(b => b.id === id);
        if (blog) openBlogModal(blog);
    };

    window.saveBlog = async function() {
        const editId = document.getElementById('blogEditId').value;
        const data = {
            icon: getVal('blogIcon') || '📰',
            title: getVal('blogTitle'),
            content: getVal('blogContent'),
            sort_order: parseInt(document.getElementById('blogOrder').value) || 0,
            is_active: document.getElementById('blogActive').value === 'true',
            updated_at: new Date().toISOString()
        };

        if (!data.title || !data.content) {
            showToast('Title and content are required.', true);
            return;
        }

        try {
            if (editId) {
                const { error } = await db.from('blog_posts').update(data).eq('id', editId);
                if (error) throw error;
            } else {
                const { error } = await db.from('blog_posts').insert([data]);
                if (error) throw error;
            }

            closeBlogModal();
            showToast('✅ Blog post saved successfully!');

            // Reload blogs
            const { data: newBlogs } = await db.from('blog_posts').select('*').order('sort_order', { ascending: true });
            blogPosts = newBlogs || [];
            renderBlogTable();
            updateOverviewStats();
        } catch (err) {
            console.error('Blog save error:', err);
            showToast('Failed to save blog post.', true);
        }
    };

    window.deleteBlog = async function(id) {
        if (!confirm('Are you sure you want to delete this blog post?')) return;
        try {
            const { error } = await db.from('blog_posts').delete().eq('id', id);
            if (error) throw error;
            blogPosts = blogPosts.filter(b => b.id !== id);
            renderBlogTable();
            updateOverviewStats();
            showToast('✅ Blog post deleted.');
        } catch (err) {
            console.error('Blog delete error:', err);
            showToast('Failed to delete blog post.', true);
        }
    };

    // ==================== PROGRAMS ====================

    function renderProgramTable() {
        const tbody = document.getElementById('programTableBody');
        if (!tbody) return;

        if (programs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state"><div class="empty-icon">📚</div>No programs found.</td></tr>';
            return;
        }

        tbody.innerHTML = programs.map(p => `
            <tr>
                <td style="font-size:1.5rem;">${p.icon || '📖'}</td>
                <td><strong>${p.title}</strong></td>
                <td>${p.age_range || '-'}</td>
                <td><span class="status-badge ${p.is_active ? 'status-active' : 'status-inactive'}">${p.is_active ? 'Active' : 'Inactive'}</span></td>
                <td class="actions">
                    <button class="btn-admin btn-edit" onclick="editProgram('${p.id}')">✏️ Edit</button>
                    <button class="btn-admin btn-danger" onclick="deleteProgram('${p.id}')">🗑️ Delete</button>
                </td>
            </tr>
        `).join('');
    }

    window.openProgramModal = function(program = null) {
        document.getElementById('programEditId').value = program ? program.id : '';
        document.getElementById('programModalTitle').textContent = program ? '✏️ Edit Program' : '➕ New Program';
        document.getElementById('programIcon').value = program ? program.icon || '' : '📖';
        document.getElementById('programTitle').value = program ? program.title || '' : '';
        document.getElementById('programAge').value = program ? program.age_range || '' : '';
        document.getElementById('programDesc').value = program ? program.description || '' : '';
        document.getElementById('programFeatures').value = program ? program.features || '' : '';
        document.getElementById('programOrder').value = program ? program.sort_order || 0 : programs.length + 1;
        document.getElementById('programActive').value = program ? String(program.is_active) : 'true';
        document.getElementById('programModal').classList.add('show');
    };

    window.closeProgramModal = function() {
        document.getElementById('programModal').classList.remove('show');
    };

    window.editProgram = function(id) {
        const program = programs.find(p => p.id === id);
        if (program) openProgramModal(program);
    };

    window.saveProgram = async function() {
        const editId = document.getElementById('programEditId').value;
        const data = {
            icon: getVal('programIcon') || '📖',
            title: getVal('programTitle'),
            age_range: getVal('programAge'),
            description: getVal('programDesc'),
            features: getVal('programFeatures'),
            sort_order: parseInt(document.getElementById('programOrder').value) || 0,
            is_active: document.getElementById('programActive').value === 'true',
            updated_at: new Date().toISOString()
        };

        if (!data.title || !data.description) {
            showToast('Title and description are required.', true);
            return;
        }

        try {
            if (editId) {
                const { error } = await db.from('programs').update(data).eq('id', editId);
                if (error) throw error;
            } else {
                const { error } = await db.from('programs').insert([data]);
                if (error) throw error;
            }

            closeProgramModal();
            showToast('✅ Program saved successfully!');

            const { data: newPrograms } = await db.from('programs').select('*').order('sort_order', { ascending: true });
            programs = newPrograms || [];
            renderProgramTable();
            updateOverviewStats();
        } catch (err) {
            console.error('Program save error:', err);
            showToast('Failed to save program.', true);
        }
    };

    window.deleteProgram = async function(id) {
        if (!confirm('Are you sure you want to delete this program?')) return;
        try {
            const { error } = await db.from('programs').delete().eq('id', id);
            if (error) throw error;
            programs = programs.filter(p => p.id !== id);
            renderProgramTable();
            updateOverviewStats();
            showToast('✅ Program deleted.');
        } catch (err) {
            console.error('Program delete error:', err);
            showToast('Failed to delete program.', true);
        }
    };

    // ==================== GALLERY ====================

    function renderGalleryGrid() {
        const grid = document.getElementById('galleryGrid');
        if (!grid) return;

        if (galleryImages.length === 0) {
            grid.innerHTML = '<div style="text-align:center;padding:40px;color:#94a3b8;font-family:\'Poppins\',sans-serif;grid-column:1/-1;"><div style="font-size:3rem;margin-bottom:10px;">🖼️</div>No images yet. Click "Upload Images" to add photos.</div>';
            return;
        }

        grid.innerHTML = galleryImages.map(img => `
            <div style="position:relative;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);background:#f8fafc;">
                <img src="${img.image_url}" alt="${img.title || ''}" style="width:100%;height:160px;object-fit:cover;display:block;">
                <div style="padding:8px 10px;">
                    <p style="font-family:'Poppins',sans-serif;font-size:0.8rem;color:#334155;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${img.title || 'Untitled'}</p>
                    <p style="font-family:'Poppins',sans-serif;font-size:0.7rem;color:#94a3b8;margin:2px 0 0;">${formatDate(img.created_at)}</p>
                </div>
                <button onclick="deleteGalleryImage('${img.id}','${img.image_url}')" style="position:absolute;top:6px;right:6px;background:rgba(220,38,38,0.9);color:#fff;border:none;border-radius:50%;width:28px;height:28px;cursor:pointer;font-size:0.75rem;display:flex;align-items:center;justify-content:center;" title="Delete">🗑️</button>
            </div>
        `).join('');
    }

    window.uploadGalleryImages = async function(files) {
        if (!files || files.length === 0) return;

        const progressDiv = document.getElementById('galleryUploadProgress');
        const progressBar = document.getElementById('galleryProgressBar');
        const progressText = document.getElementById('galleryProgressText');
        if (progressDiv) progressDiv.style.display = 'block';

        let uploaded = 0;
        const total = files.length;

        for (const file of files) {
            try {
                // Generate unique filename
                const ext = file.name.split('.').pop();
                const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

                // Upload to Supabase Storage
                const { data: uploadData, error: uploadError } = await db.storage
                    .from('gallery')
                    .upload(fileName, file, { cacheControl: '3600', upsert: false });

                if (uploadError) throw uploadError;

                // Get public URL
                const { data: urlData } = db.storage.from('gallery').getPublicUrl(fileName);
                const publicUrl = urlData.publicUrl;

                // Insert into gallery table
                const { error: insertError } = await db.from('gallery').insert([{
                    title: file.name.replace(/\.[^/.]+$/, ''),
                    image_url: publicUrl,
                    sort_order: galleryImages.length + uploaded + 1
                }]);

                if (insertError) throw insertError;

                uploaded++;
                if (progressBar) progressBar.style.width = `${Math.round((uploaded / total) * 100)}%`;
                if (progressText) progressText.textContent = `Uploaded ${uploaded} of ${total}...`;

            } catch (err) {
                console.error('Upload error:', err);
                showToast(`Failed to upload ${file.name}`, true);
            }
        }

        // Reset file input
        const fileInput = document.getElementById('galleryFileInput');
        if (fileInput) fileInput.value = '';

        // Hide progress
        if (progressDiv) {
            setTimeout(() => {
                progressDiv.style.display = 'none';
                if (progressBar) progressBar.style.width = '0%';
            }, 1000);
        }

        if (uploaded > 0) {
            showToast(`✅ ${uploaded} image${uploaded > 1 ? 's' : ''} uploaded successfully!`);
            // Reload gallery
            const { data: newGallery } = await db.from('gallery').select('*').order('created_at', { ascending: false });
            galleryImages = newGallery || [];
            renderGalleryGrid();
            updateOverviewStats();
        }
    };

    window.deleteGalleryImage = async function(id, imageUrl) {
        if (!confirm('Are you sure you want to delete this image?')) return;
        try {
            // Extract filename from URL
            const urlParts = imageUrl.split('/');
            const fileName = urlParts[urlParts.length - 1];

            // Delete from storage
            await db.storage.from('gallery').remove([fileName]);

            // Delete from table
            const { error } = await db.from('gallery').delete().eq('id', id);
            if (error) throw error;

            galleryImages = galleryImages.filter(g => g.id !== id);
            renderGalleryGrid();
            updateOverviewStats();
            showToast('✅ Image deleted.');
        } catch (err) {
            console.error('Gallery delete error:', err);
            showToast('Failed to delete image.', true);
        }
    };

    // ==================== BANNER SLIDES ====================

    function renderBannerGrid() {
        const grid = document.getElementById('bannerGrid');
        if (!grid) return;

        if (bannerSlides.length === 0) {
            grid.innerHTML = '<div style="text-align:center;padding:40px;color:#94a3b8;font-family:\'Poppins\',sans-serif;grid-column:1/-1;"><div style="font-size:3rem;margin-bottom:10px;">🎞️</div>No banner slides yet. Click "Upload Slide Image" to add.</div>';
            return;
        }

        grid.innerHTML = bannerSlides.map(slide => `
            <div style="position:relative;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);background:#f8fafc;">
                <img src="${slide.image_url}" alt="${slide.title || ''}" style="width:100%;height:180px;object-fit:cover;display:block;">
                <div style="position:absolute;top:8px;left:8px;display:flex;gap:6px;">
                    <span style="background:${slide.is_active ? '#10b981' : '#94a3b8'};color:#fff;font-family:'Poppins',sans-serif;font-size:0.65rem;padding:3px 8px;border-radius:20px;font-weight:600;">${slide.is_active ? 'Active' : 'Inactive'}</span>
                    <span style="background:rgba(0,0,0,0.5);color:#fff;font-family:'Poppins',sans-serif;font-size:0.65rem;padding:3px 8px;border-radius:20px;">Order: ${slide.sort_order || 0}</span>
                </div>
                <div style="padding:10px 12px;">
                    <input type="text" value="${(slide.title || '').replace(/"/g, '&quot;')}" placeholder="Slide title (e.g. শরীফ কিন্ডার গার্টেন...)" onchange="updateBannerField('${slide.id}','title',this.value)" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-family:var(--font-bangla);font-size:0.8rem;margin-bottom:6px;box-sizing:border-box;">
                    <input type="text" value="${(slide.subtitle || '').replace(/"/g, '&quot;')}" placeholder="Subtitle text" onchange="updateBannerField('${slide.id}','subtitle',this.value)" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-family:var(--font-bangla);font-size:0.8rem;margin-bottom:6px;box-sizing:border-box;">
                    <div style="display:flex;gap:6px;">
                        <input type="text" value="${(slide.link_text || '').replace(/"/g, '&quot;')}" placeholder="Button text" onchange="updateBannerField('${slide.id}','link_text',this.value)" style="flex:1;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-family:var(--font-bangla);font-size:0.75rem;box-sizing:border-box;">
                        <input type="text" value="${(slide.link_url || '').replace(/"/g, '&quot;')}" placeholder="Link URL" onchange="updateBannerField('${slide.id}','link_url',this.value)" style="flex:1;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-family:'Poppins',sans-serif;font-size:0.75rem;box-sizing:border-box;">
                    </div>
                    <div style="display:flex;gap:6px;margin-top:8px;">
                        <input type="number" value="${slide.sort_order || 0}" min="0" onchange="updateBannerField('${slide.id}','sort_order',parseInt(this.value))" style="width:60px;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-family:'Poppins',sans-serif;font-size:0.75rem;" title="Sort order">
                        <button onclick="toggleBannerActive('${slide.id}',${!slide.is_active})" style="flex:1;padding:6px;border:none;border-radius:6px;cursor:pointer;font-family:'Poppins',sans-serif;font-size:0.75rem;font-weight:600;background:${slide.is_active ? '#fef2f2' : '#ecfdf5'};color:${slide.is_active ? '#dc2626' : '#059669'};">${slide.is_active ? 'Deactivate' : 'Activate'}</button>
                        <button onclick="deleteBannerSlide('${slide.id}','${slide.image_url}')" style="padding:6px 10px;border:none;border-radius:6px;cursor:pointer;background:#fef2f2;color:#dc2626;font-size:0.8rem;" title="Delete">🗑️</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    window.uploadBannerImage = async function(files) {
        if (!files || files.length === 0) return;
        const file = files[0];

        const progressDiv = document.getElementById('bannerUploadProgress');
        const progressBar = document.getElementById('bannerProgressBar');
        const progressText = document.getElementById('bannerProgressText');
        if (progressDiv) progressDiv.style.display = 'block';
        if (progressBar) progressBar.style.width = '30%';
        if (progressText) progressText.textContent = 'Uploading image...';

        try {
            const ext = file.name.split('.').pop();
            const fileName = `banner_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

            const { data: uploadData, error: uploadError } = await db.storage
                .from('gallery')
                .upload(fileName, file, { cacheControl: '3600', upsert: false });

            if (uploadError) throw uploadError;
            if (progressBar) progressBar.style.width = '70%';

            const { data: urlData } = db.storage.from('gallery').getPublicUrl(fileName);
            const publicUrl = urlData.publicUrl;

            const { error: insertError } = await db.from('banner_slides').insert([{
                image_url: publicUrl,
                title: '',
                subtitle: '',
                link_text: 'এখনই ভর্তি হোন',
                link_url: 'contact.html',
                sort_order: bannerSlides.length + 1,
                is_active: true
            }]);

            if (insertError) throw insertError;
            if (progressBar) progressBar.style.width = '100%';

            showToast('✅ Banner slide uploaded!');

            const { data: newBanners } = await db.from('banner_slides').select('*').order('sort_order', { ascending: true });
            bannerSlides = newBanners || [];
            renderBannerGrid();

        } catch (err) {
            console.error('Banner upload error:', err);
            showToast('Failed to upload banner image.', true);
        }

        const fileInput = document.getElementById('bannerFileInput');
        if (fileInput) fileInput.value = '';
        if (progressDiv) {
            setTimeout(() => {
                progressDiv.style.display = 'none';
                if (progressBar) progressBar.style.width = '0%';
            }, 1000);
        }
    };

    window.updateBannerField = async function(id, field, value) {
        try {
            const update = {};
            update[field] = value;
            const { error } = await db.from('banner_slides').update(update).eq('id', id);
            if (error) throw error;

            const slide = bannerSlides.find(s => s.id === id);
            if (slide) slide[field] = value;

            if (field === 'sort_order') {
                bannerSlides.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
                renderBannerGrid();
            }
            showToast('✅ Updated.');
        } catch (err) {
            console.error('Banner update error:', err);
            showToast('Failed to update.', true);
        }
    };

    window.toggleBannerActive = async function(id, newState) {
        try {
            const { error } = await db.from('banner_slides').update({ is_active: newState }).eq('id', id);
            if (error) throw error;
            const slide = bannerSlides.find(s => s.id === id);
            if (slide) slide.is_active = newState;
            renderBannerGrid();
            showToast('✅ Status updated.');
        } catch (err) {
            console.error('Banner toggle error:', err);
            showToast('Failed to update status.', true);
        }
    };

    window.deleteBannerSlide = async function(id, imageUrl) {
        if (!confirm('Are you sure you want to delete this banner slide?')) return;
        try {
            const urlParts = imageUrl.split('/');
            const fileName = urlParts[urlParts.length - 1];
            await db.storage.from('gallery').remove([fileName]);

            const { error } = await db.from('banner_slides').delete().eq('id', id);
            if (error) throw error;

            bannerSlides = bannerSlides.filter(s => s.id !== id);
            renderBannerGrid();
            showToast('✅ Banner slide deleted.');
        } catch (err) {
            console.error('Banner delete error:', err);
            showToast('Failed to delete banner slide.', true);
        }
    };

    // ==================== STUDENTS ====================

    function renderStudentTable(data) {
        const tbody = document.getElementById('studentTableBody');
        if (!tbody) return;

        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><div class="empty-icon">👨‍🎓</div>No student records found.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map((s, i) => `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${s.student_name}</strong><br><small style="color:#999;">${s.student_gender}</small></td>
                <td>${s.student_class}</td>
                <td>${s.parent_name}<br><small style="color:#999;">(${s.parent_relation})</small></td>
                <td><a href="tel:${s.parent_phone}" style="color:var(--primary-color);text-decoration:none;">${s.parent_phone}</a></td>
                <td>${formatDate(s.created_at)}</td>
                <td class="actions">
                    <button class="btn-admin btn-danger" onclick="deleteStudentAdmin('${s.id}')">🗑️</button>
                </td>
            </tr>
        `).join('');
    }

    function filterStudents() {
        const query = (document.getElementById('adminStudentSearch').value || '').toLowerCase();
        const classFilter = document.getElementById('adminClassFilter').value;

        let filtered = students;
        if (query) {
            filtered = filtered.filter(s =>
                (s.student_name || '').toLowerCase().includes(query) ||
                (s.parent_name || '').toLowerCase().includes(query) ||
                (s.parent_phone || '').includes(query)
            );
        }
        if (classFilter) {
            filtered = filtered.filter(s => s.student_class === classFilter);
        }
        renderStudentTable(filtered);
    }

    window.deleteStudentAdmin = async function(id) {
        if (!confirm('Are you sure you want to delete this student record?')) return;
        try {
            const { error } = await db.from('students').delete().eq('id', id);
            if (error) throw error;
            students = students.filter(s => s.id !== id);
            renderStudentTable(students);
            updateOverviewStats();
            showToast('✅ Student record deleted.');
        } catch (err) {
            console.error('Student delete error:', err);
            showToast('Failed to delete student.', true);
        }
    };

    window.exportStudents = function() {
        if (students.length === 0) {
            showToast('No data to export.', true);
            return;
        }

        let csv = 'SL,Student Name,Class,Gender,Date of Birth,Blood Group,Guardian,Relation,Phone,Email,Address,Date\n';
        students.forEach((s, i) => {
            csv += `${i+1},"${s.student_name || ''}","${s.student_class || ''}","${s.student_gender || ''}","${s.student_dob || ''}","${s.student_blood || ''}","${s.parent_name || ''}","${s.parent_relation || ''}","${s.parent_phone || ''}","${s.parent_email || ''}","${(s.parent_address || '').replace(/"/g, '""')}","${s.created_at || ''}"\n`;
        });

        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'students_' + new Date().toISOString().split('T')[0] + '.csv';
        link.click();
        showToast('✅ CSV file downloading!');
    };

    // ==================== STAFF MEMBERS ====================

    function renderStaffTable() {
        const tbody = document.getElementById('staffTableBody');
        if (!tbody) return;

        if (staffMembers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><div class="empty-icon">👨‍🏫</div>No staff members yet. Click "Add Staff" to add principal or teachers.</td></tr>';
            return;
        }

        tbody.innerHTML = staffMembers.map((s, i) => `
            <tr>
                <td><img src="${s.image_url || ''}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #e2e8f0;${s.image_url ? '' : 'display:none;'}"><span style="${s.image_url ? 'display:none;' : ''}font-size:1.5rem;">👤</span></td>
                <td style="font-weight:600;">${s.name || '-'}</td>
                <td><span style="background:${s.role === 'principal' ? '#fef3c7' : '#dbeafe'};color:${s.role === 'principal' ? '#92400e' : '#1e40af'};padding:3px 10px;border-radius:20px;font-size:0.75rem;font-weight:600;">${s.role === 'principal' ? 'Principal' : 'Teacher'}</span></td>
                <td>${s.designation || '-'}</td>
                <td><span style="color:${s.is_active ? '#059669' : '#dc2626'};font-weight:600;">${s.is_active ? 'Active' : 'Inactive'}</span></td>
                <td>${s.sort_order || 0}</td>
                <td>
                    <button class="btn-admin btn-secondary" onclick="editStaff('${s.id}')" style="padding:4px 10px;font-size:0.75rem;">✏️ Edit</button>
                    <button class="btn-admin" onclick="deleteStaff('${s.id}','${(s.image_url || '').replace(/'/g, "\\'")}')" style="padding:4px 10px;font-size:0.75rem;background:#fef2f2;color:#dc2626;">🗑️</button>
                </td>
            </tr>
        `).join('');
    }

    window.openStaffModal = function(editId) {
        document.getElementById('staffEditId').value = '';
        document.getElementById('staffName').value = '';
        document.getElementById('staffRole').value = 'teacher';
        document.getElementById('staffDesignation').value = '';
        document.getElementById('staffQualification').value = '';
        document.getElementById('staffPhone').value = '';
        document.getElementById('staffOrder').value = '0';
        document.getElementById('staffActive').value = 'true';
        document.getElementById('staffImageUrl').value = '';
        document.getElementById('staffPhotoPreview').style.display = 'none';
        document.getElementById('staffPhotoInput').value = '';
        document.getElementById('staffModalTitle').textContent = '➕ Add Staff Member';
        document.getElementById('staffModal').classList.add('show');
    };

    window.closeStaffModal = function() {
        document.getElementById('staffModal').classList.remove('show');
    };

    window.editStaff = function(id) {
        const s = staffMembers.find(x => x.id === id);
        if (!s) return;
        document.getElementById('staffEditId').value = s.id;
        document.getElementById('staffName').value = s.name || '';
        document.getElementById('staffRole').value = s.role || 'teacher';
        document.getElementById('staffDesignation').value = s.designation || '';
        document.getElementById('staffQualification').value = s.qualification || '';
        document.getElementById('staffPhone').value = s.phone || '';
        document.getElementById('staffOrder').value = s.sort_order || 0;
        document.getElementById('staffActive').value = s.is_active ? 'true' : 'false';
        document.getElementById('staffImageUrl').value = s.image_url || '';
        const preview = document.getElementById('staffPhotoPreview');
        if (s.image_url) {
            preview.src = s.image_url;
            preview.style.display = 'block';
        } else {
            preview.style.display = 'none';
        }
        document.getElementById('staffModalTitle').textContent = '✏️ Edit Staff Member';
        document.getElementById('staffModal').classList.add('show');
    };

    window.previewStaffPhoto = function(input) {
        if (input.files && input.files[0]) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const preview = document.getElementById('staffPhotoPreview');
                preview.src = e.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(input.files[0]);
        }
    };

    async function uploadStaffPhoto(file) {
        const ext = file.name.split('.').pop();
        const fileName = `staff_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

        const { data: uploadData, error: uploadError } = await db.storage
            .from('gallery')
            .upload(fileName, file, { cacheControl: '3600', upsert: false });

        if (uploadError) throw uploadError;

        const { data: urlData } = db.storage.from('gallery').getPublicUrl(fileName);
        return urlData.publicUrl;
    }

    window.saveStaff = async function() {
        const editId = document.getElementById('staffEditId').value;
        const name = document.getElementById('staffName').value.trim();
        const role = document.getElementById('staffRole').value;
        const designation = document.getElementById('staffDesignation').value.trim();
        const qualification = document.getElementById('staffQualification').value.trim();
        const phone = document.getElementById('staffPhone').value.trim();
        const sort_order = parseInt(document.getElementById('staffOrder').value) || 0;
        const is_active = document.getElementById('staffActive').value === 'true';
        let image_url = document.getElementById('staffImageUrl').value;

        if (!name) {
            showToast('Please enter a name.', true);
            return;
        }

        try {
            // Upload photo if new file selected
            const fileInput = document.getElementById('staffPhotoInput');
            if (fileInput.files && fileInput.files[0]) {
                showToast('Uploading photo...');
                image_url = await uploadStaffPhoto(fileInput.files[0]);
            }

            const staffData = { name, role, designation, qualification, phone, image_url, sort_order, is_active };
            console.log('Saving staff data:', staffData);

            if (editId) {
                const { data, error } = await db.from('staff_members').update(staffData).eq('id', editId).select();
                if (error) throw error;
                console.log('Update response:', data);
                const idx = staffMembers.findIndex(s => s.id === editId);
                if (idx !== -1) staffMembers[idx] = { ...staffMembers[idx], ...staffData };
                showToast('✅ Staff member updated.');
            } else {
                const { data, error } = await db.from('staff_members').insert([staffData]).select();
                console.log('Insert response:', data, 'Error:', error);
                if (error) throw error;
                if (data && data[0]) staffMembers.push(data[0]);
                showToast('✅ Staff member added.');
            }

            // Re-sort
            staffMembers.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
            renderStaffTable();
            closeStaffModal();
        } catch (err) {
            console.error('Staff save error:', err);
            showToast('Failed to save: ' + (err.message || err), true);
        }
    };

    window.deleteStaff = async function(id, imageUrl) {
        if (!confirm('Are you sure you want to delete this staff member?')) return;
        try {
            // Delete photo from storage if exists
            if (imageUrl) {
                const urlParts = imageUrl.split('/');
                const fileName = urlParts[urlParts.length - 1];
                await db.storage.from('gallery').remove([fileName]);
            }

            const { error } = await db.from('staff_members').delete().eq('id', id);
            if (error) throw error;
            staffMembers = staffMembers.filter(s => s.id !== id);
            renderStaffTable();
            showToast('✅ Staff member deleted.');
        } catch (err) {
            console.error('Staff delete error:', err);
            showToast('Failed to delete staff member.', true);
        }
    };

    // ==================== HELPERS ====================

    function formatDate(dateStr) {
        if (!dateStr) return '-';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '-';
            return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        } catch (e) {
            return dateStr;
        }
    }

    function showToast(msg, isError = false) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = msg;
        toast.className = 'toast' + (isError ? ' error' : '');
        toast.style.display = 'block';
        setTimeout(() => { toast.style.display = 'none'; }, 3000);
    }

    window.switchPanel = function(panelName) {
        document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));

        const panel = document.getElementById('panel-' + panelName);
        if (panel) panel.classList.add('active');

        const link = document.querySelector(`.sidebar-menu a[data-panel="${panelName}"]`);
        if (link) link.classList.add('active');
    };

    window.logout = function() {
        localStorage.removeItem('skg_currentUser');
        window.location.href = 'login.html';
    };

    // ==================== CHANGE ADMIN PASSWORD ====================
    // Secret PIN - only the site owner knows this. Change it here to your own secret PIN.
    const SECURITY_PIN = '761537';

    window.changeAdminPassword = async function() {
        const pin = document.getElementById('securityPin').value.trim();
        const currentPass = document.getElementById('currentPassword').value;
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmNewPassword').value;

        // Step 1: Verify security PIN
        if (!pin) {
            showToast('⚠️ Security PIN is required.', true);
            return;
        }
        if (pin !== SECURITY_PIN) {
            showToast('❌ Invalid Security PIN. Access denied.', true);
            document.getElementById('securityPin').value = '';
            return;
        }

        if (!currentPass || !newPass || !confirmPass) {
            showToast('Please fill in all password fields.', true);
            return;
        }

        if (newPass.length < 6) {
            showToast('New password must be at least 6 characters.', true);
            return;
        }

        if (newPass !== confirmPass) {
            showToast('New passwords do not match.', true);
            return;
        }

        // Step 2: Verify current password from Supabase
        let storedPass = 'admin123';
        try {
            const { data: passRow } = await db.from('site_content').select('content').eq('id', 'admin_password').limit(1);
            if (passRow && passRow.length > 0 && passRow[0].content) {
                storedPass = passRow[0].content;
            }
        } catch(e) { console.error('Password fetch error:', e); }

        if (currentPass !== storedPass) {
            showToast('Current password is incorrect.', true);
            return;
        }

        // Step 3: Save new password to Supabase using upsert
        try {
            const { error } = await db.from('site_content').upsert({
                id: 'admin_password',
                section: 'settings',
                content: newPass,
                updated_at: new Date().toISOString()
            }, { onConflict: 'id' });

            if (error) throw error;

            showToast('✅ Password changed successfully!');
            document.getElementById('securityPin').value = '';
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmNewPassword').value = '';
        } catch (err) {
            console.error('Password save error:', err);
            showToast('Failed to save password: ' + (err.message || err), true);
        }
    };

    // ==================== NOTICES CRUD ====================

    function renderNoticesTable() {
        const tbody = document.getElementById('noticesTableBody');
        if (!tbody) return;

        if (noticeItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:#94a3b8;">No notices yet. Click "+ Add Notice" to create one.</td></tr>';
            return;
        }

        tbody.innerHTML = noticeItems.map(n => `
            <tr style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:10px 12px;font-size:0.88rem;max-width:250px;">
                    <strong>${n.title}</strong>
                    <div style="font-size:0.75rem;color:#94a3b8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px;">${(n.content || '').substring(0, 60)}...</div>
                </td>
                <td style="padding:10px 12px;">${n.is_pinned ? '<span style="color:#f59e0b;font-weight:600;">📌 Yes</span>' : '<span style="color:#94a3b8;">No</span>'}</td>
                <td style="padding:10px 12px;">${n.is_active ? '<span style="color:#10b981;font-weight:600;">Active</span>' : '<span style="color:#ef4444;">Inactive</span>'}</td>
                <td style="padding:10px 12px;font-size:0.8rem;color:#64748b;">${formatDate(n.created_at)}</td>
                <td style="padding:10px 12px;">
                    <button onclick="editNoticeItem('${n.id}')" style="background:#eff6ff;color:#1e40af;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;font-size:0.78rem;margin-right:4px;">Edit</button>
                    <button onclick="deleteNoticeItem('${n.id}')" style="background:#fef2f2;color:#dc2626;border:none;padding:5px 10px;border-radius:6px;cursor:pointer;font-size:0.78rem;">Delete</button>
                </td>
            </tr>
        `).join('');
    }

    window.openNoticeModal = function(editId) {
        document.getElementById('noticeEditId').value = '';
        document.getElementById('noticeFormTitle').value = '';
        document.getElementById('noticeFormContent').value = '';
        document.getElementById('noticeFormPinned').value = 'false';
        document.getElementById('noticeFormActive').value = 'true';
        document.getElementById('noticeModalTitle').textContent = 'Add New Notice';
        document.getElementById('noticeModal').classList.add('show');
    };

    window.closeNoticeModal = function() {
        document.getElementById('noticeModal').classList.remove('show');
    };

    window.editNoticeItem = function(id) {
        const notice = noticeItems.find(n => n.id === id);
        if (!notice) return;

        document.getElementById('noticeEditId').value = notice.id;
        document.getElementById('noticeFormTitle').value = notice.title || '';
        document.getElementById('noticeFormContent').value = notice.content || '';
        document.getElementById('noticeFormPinned').value = String(notice.is_pinned);
        document.getElementById('noticeFormActive').value = String(notice.is_active);
        document.getElementById('noticeModalTitle').textContent = 'Edit Notice';
        document.getElementById('noticeModal').classList.add('show');
    };

    window.saveNoticeItem = async function() {
        const editId = document.getElementById('noticeEditId').value;
        const title = document.getElementById('noticeFormTitle').value.trim();
        const content = document.getElementById('noticeFormContent').value.trim();
        const is_pinned = document.getElementById('noticeFormPinned').value === 'true';
        const is_active = document.getElementById('noticeFormActive').value === 'true';

        if (!title || !content) {
            showToast('Title and content are required.', true);
            return;
        }

        const noticeData = { title, content, is_pinned, is_active, updated_at: new Date().toISOString() };

        try {
            if (editId) {
                const { data, error } = await db.from('notices').update(noticeData).eq('id', editId).select();
                if (error) throw error;
                const idx = noticeItems.findIndex(n => n.id === editId);
                if (idx !== -1 && data && data[0]) noticeItems[idx] = data[0];
                showToast('Notice updated successfully.');
            } else {
                const { data, error } = await db.from('notices').insert([noticeData]).select();
                if (error) throw error;
                if (data && data[0]) noticeItems.unshift(data[0]);
                showToast('Notice added successfully.');
            }
            renderNoticesTable();
            closeNoticeModal();
        } catch (err) {
            console.error('Notice save error:', err);
            showToast('Failed to save notice: ' + (err.message || err), true);
        }
    };

    window.deleteNoticeItem = async function(id) {
        if (!confirm('Are you sure you want to delete this notice?')) return;
        try {
            const { error } = await db.from('notices').delete().eq('id', id);
            if (error) throw error;
            noticeItems = noticeItems.filter(n => n.id !== id);
            renderNoticesTable();
            showToast('Notice deleted.');
        } catch (err) {
            console.error('Notice delete error:', err);
            showToast('Failed to delete notice.', true);
        }
    };

    // ==================== FORM FIELDS ====================

    window.renderFormFieldsTable = function(group) {
        currentFieldGroup = group || 'parent';
        const tbody = document.getElementById('formFieldsTableBody');
        if (!tbody) return;

        // Update group buttons
        const btnParent = document.getElementById('btnGroupParent');
        const btnStudent = document.getElementById('btnGroupStudent');
        if (btnParent) btnParent.style.opacity = currentFieldGroup === 'parent' ? '1' : '0.6';
        if (btnStudent) btnStudent.style.opacity = currentFieldGroup === 'student' ? '1' : '0.6';

        const filtered = formFields.filter(f => f.field_group === currentFieldGroup);

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><div class="empty-icon">📋</div>No fields found for this group.</td></tr>';
            renderFormPreview();
            return;
        }

        tbody.innerHTML = filtered.map(f => `
            <tr>
                <td>${f.sort_order}</td>
                <td><strong>${f.label}</strong><br><small style="color:#999;">${f.field_key}</small></td>
                <td><span class="status-badge ${f.field_type === 'image' ? 'status-active' : ''}" style="background:#eff6ff;color:#1e40af;">${f.field_type}</span></td>
                <td><span class="status-badge ${f.is_required ? 'status-active' : 'status-inactive'}">${f.is_required ? 'Yes' : 'No'}</span></td>
                <td>
                    <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;">
                        <input type="checkbox" ${f.is_visible ? 'checked' : ''} onchange="toggleFieldVisibility('${f.id}', this.checked)" style="cursor:pointer;width:16px;height:16px;">
                        <span style="font-size:0.8rem;">${f.is_visible ? 'Visible' : 'Hidden'}</span>
                    </label>
                </td>
                <td class="actions">
                    <button class="btn-admin btn-edit" onclick="editFormField('${f.id}')">Edit</button>
                    <button class="btn-admin btn-danger" onclick="deleteFormField('${f.id}')">Delete</button>
                </td>
            </tr>
        `).join('');

        renderFormPreview();
    };

    function renderFormPreview() {
        const area = document.getElementById('formPreviewArea');
        if (!area) return;

        const parentFields = formFields.filter(f => f.field_group === 'parent' && f.is_visible);
        const studentFields = formFields.filter(f => f.field_group === 'student' && f.is_visible);

        let html = '';

        if (parentFields.length > 0) {
            html += '<fieldset style="border:2px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:16px;"><legend style="font-family:Poppins,sans-serif;font-weight:600;color:#334155;padding:0 8px;">অভিভাবকের তথ্য</legend>';
            html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">';
            parentFields.forEach(f => { html += renderPreviewField(f); });
            html += '</div></fieldset>';
        }

        if (studentFields.length > 0) {
            html += '<fieldset style="border:2px solid #e2e8f0;border-radius:10px;padding:16px;"><legend style="font-family:Poppins,sans-serif;font-weight:600;color:#334155;padding:0 8px;">ছাত্র/ছাত্রীর তথ্য</legend>';
            html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">';
            studentFields.forEach(f => { html += renderPreviewField(f); });
            html += '</div></fieldset>';
        }

        if (!html) html = '<p style="text-align:center;color:#94a3b8;font-family:Poppins,sans-serif;">No visible fields configured.</p>';
        area.innerHTML = html;
    }

    function renderPreviewField(f) {
        const req = f.is_required ? ' *' : '';
        const style = f.field_type === 'textarea' || f.field_type === 'image' ? 'grid-column:1/-1;' : '';
        let input = '';

        if (f.field_type === 'select') {
            const opts = (f.options || []).map(o => `<option>${o}</option>`).join('');
            input = `<select disabled style="width:100%;padding:8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;background:#fff;"><option value="">নির্বাচন করুন</option>${opts}</select>`;
        } else if (f.field_type === 'textarea') {
            input = `<textarea disabled rows="2" placeholder="${f.placeholder || ''}" style="width:100%;padding:8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;resize:none;box-sizing:border-box;"></textarea>`;
        } else if (f.field_type === 'image') {
            input = `<div style="border:2px dashed #cbd5e1;border-radius:8px;padding:20px;text-align:center;color:#94a3b8;font-size:0.85rem;">📷 Click to upload image</div>`;
        } else {
            input = `<input type="${f.field_type}" disabled placeholder="${f.placeholder || ''}" style="width:100%;padding:8px;border:1px solid #e2e8f0;border-radius:6px;font-size:0.85rem;box-sizing:border-box;">`;
        }

        return `<div style="${style}"><label style="display:block;font-family:Poppins,sans-serif;font-size:0.82rem;color:#475569;margin-bottom:4px;font-weight:500;">${f.label}${req}</label>${input}</div>`;
    }

    window.toggleFieldVisibility = async function(id, visible) {
        try {
            const { error } = await db.from('form_fields').update({ is_visible: visible, updated_at: new Date().toISOString() }).eq('id', id);
            if (error) throw error;
            const field = formFields.find(f => f.id === id);
            if (field) field.is_visible = visible;
            renderFormFieldsTable(currentFieldGroup);
            showToast(visible ? 'Field is now visible.' : 'Field is now hidden.');
        } catch (err) {
            console.error('Toggle visibility error:', err);
            showToast('Failed to update field.', true);
        }
    };

    window.openFieldModal = function(editData) {
        document.getElementById('fieldEditId').value = '';
        document.getElementById('fieldKey').value = '';
        document.getElementById('fieldKey').readOnly = false;
        document.getElementById('fieldLabel').value = '';
        document.getElementById('fieldType').value = 'text';
        document.getElementById('fieldGroup').value = currentFieldGroup;
        document.getElementById('fieldPlaceholder').value = '';
        document.getElementById('fieldOptions').value = '';
        document.getElementById('fieldOrder').value = '0';
        document.getElementById('fieldRequired').value = 'false';
        document.getElementById('fieldVisible').value = 'true';
        document.getElementById('fieldModalTitle').textContent = '➕ Add New Field';
        document.getElementById('fieldOptionsGroup').style.display = 'none';

        if (editData) {
            document.getElementById('fieldEditId').value = editData.id;
            document.getElementById('fieldKey').value = editData.field_key;
            document.getElementById('fieldKey').readOnly = true;
            document.getElementById('fieldLabel').value = editData.label;
            document.getElementById('fieldType').value = editData.field_type;
            document.getElementById('fieldGroup').value = editData.field_group;
            document.getElementById('fieldPlaceholder').value = editData.placeholder || '';
            document.getElementById('fieldOptions').value = (editData.options || []).join('\n');
            document.getElementById('fieldOrder').value = editData.sort_order || 0;
            document.getElementById('fieldRequired').value = String(editData.is_required);
            document.getElementById('fieldVisible').value = String(editData.is_visible);
            document.getElementById('fieldModalTitle').textContent = '✏️ Edit Field';
            if (editData.field_type === 'select') {
                document.getElementById('fieldOptionsGroup').style.display = 'block';
            }
        }

        document.getElementById('fieldModal').classList.add('show');
    };

    window.closeFieldModal = function() {
        document.getElementById('fieldModal').classList.remove('show');
    };

    window.toggleFieldOptions = function() {
        const type = document.getElementById('fieldType').value;
        document.getElementById('fieldOptionsGroup').style.display = type === 'select' ? 'block' : 'none';
    };

    window.editFormField = function(id) {
        const field = formFields.find(f => f.id === id);
        if (field) openFieldModal(field);
    };

    window.saveFormField = async function() {
        const editId = document.getElementById('fieldEditId').value;
        const field_key = document.getElementById('fieldKey').value.trim();
        const label = document.getElementById('fieldLabel').value.trim();
        const field_type = document.getElementById('fieldType').value;
        const field_group = document.getElementById('fieldGroup').value;
        const placeholder = document.getElementById('fieldPlaceholder').value.trim();
        const optionsText = document.getElementById('fieldOptions').value.trim();
        const sort_order = parseInt(document.getElementById('fieldOrder').value) || 0;
        const is_required = document.getElementById('fieldRequired').value === 'true';
        const is_visible = document.getElementById('fieldVisible').value === 'true';

        if (!field_key || !label) {
            showToast('Field key and label are required.', true);
            return;
        }

        if (!/^[a-z_][a-z0-9_]*$/.test(field_key)) {
            showToast('Field key must be lowercase letters, numbers, and underscores only.', true);
            return;
        }

        const options = field_type === 'select' ? optionsText.split('\n').map(o => o.trim()).filter(Boolean) : [];

        const fieldData = {
            field_key, label, field_type, field_group, placeholder,
            options: JSON.stringify(options),
            sort_order, is_required, is_visible,
            updated_at: new Date().toISOString()
        };

        try {
            if (editId) {
                const { data, error } = await db.from('form_fields').update(fieldData).eq('id', editId).select();
                if (error) throw error;
                const idx = formFields.findIndex(f => f.id === editId);
                if (idx !== -1 && data && data[0]) {
                    data[0].options = options;
                    formFields[idx] = data[0];
                }
                showToast('Field updated successfully.');
            } else {
                const { data, error } = await db.from('form_fields').insert([fieldData]).select();
                if (error) throw error;
                if (data && data[0]) {
                    data[0].options = options;
                    formFields.push(data[0]);
                }
                showToast('Field added successfully.');
            }
            formFields.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
            renderFormFieldsTable(currentFieldGroup);
            closeFieldModal();
        } catch (err) {
            console.error('Field save error:', err);
            showToast('Failed to save field: ' + (err.message || err), true);
        }
    };

    window.deleteFormField = async function(id) {
        if (!confirm('Are you sure you want to delete this field? This cannot be undone.')) return;
        try {
            const { error } = await db.from('form_fields').delete().eq('id', id);
            if (error) throw error;
            formFields = formFields.filter(f => f.id !== id);
            renderFormFieldsTable(currentFieldGroup);
            showToast('Field deleted.');
        } catch (err) {
            console.error('Field delete error:', err);
            showToast('Failed to delete field.', true);
        }
    };
})();
