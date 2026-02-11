// Supabase Configuration
const SUPABASE_URL = 'https://fmtsassoovpjmalkigbm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtdHNhc3Nvb3Zwam1hbGtpZ2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA2MjQ5NTUsImV4cCI6MjA4NjIwMDk1NX0.54vHgYpzGDGHegHGPQiHHRVvoNjgrBaDQnSLsjK4zzw';

// Create Supabase client
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
