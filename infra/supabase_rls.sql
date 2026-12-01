-- ==============================================================================
-- AuraHealth: Supabase Row Level Security (RLS) & Policies
-- ==============================================================================

-- Enable Row Level Security on all application tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE safety_events ENABLE ROW LEVEL SECURITY;

-- 1. USERS POLICIES
CREATE POLICY "Users can view their own profile"
    ON users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update their own locale and settings"
    ON users FOR UPDATE
    USING (auth.uid() = id);

-- 2. CONSENTS POLICIES
CREATE POLICY "Users can view their own consents"
    ON consents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own consents"
    ON consents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 3. HEALTH PROFILES POLICIES
CREATE POLICY "Users can view their own health profile"
    ON health_profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert or update their own health profile"
    ON health_profiles FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 4. CONVERSATIONS POLICIES
CREATE POLICY "Users can view their own conversations"
    ON conversations FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own conversations"
    ON conversations FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own conversations"
    ON conversations FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own conversations"
    ON conversations FOR DELETE
    USING (auth.uid() = user_id);

-- 5. MESSAGES POLICIES
CREATE POLICY "Users can view messages in their conversations"
    ON messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM conversations
            WHERE conversations.id = messages.conversation_id
            AND conversations.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert messages into their conversations"
    ON messages FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM conversations
            WHERE conversations.id = messages.conversation_id
            AND conversations.user_id = auth.uid()
        )
    );

-- 6. LAB REPORTS POLICIES
CREATE POLICY "Users can view their own lab reports"
    ON lab_reports FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can upload their own lab reports"
    ON lab_reports FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lab reports"
    ON lab_reports FOR DELETE
    USING (auth.uid() = user_id);

-- 7. LAB RESULTS POLICIES
CREATE POLICY "Users can view their own lab results"
    ON lab_results FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM lab_reports
            WHERE lab_reports.id = lab_results.report_id
            AND lab_reports.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own lab results"
    ON lab_results FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM lab_reports
            WHERE lab_reports.id = lab_results.report_id
            AND lab_reports.user_id = auth.uid()
        )
    );

-- 8. USAGE COUNTERS POLICIES
CREATE POLICY "Users can view their own usage counters"
    ON usage_counters FOR SELECT
    USING (auth.uid() = user_id);

-- 8b. DAILY CHECK-INS POLICIES
CREATE POLICY "Users can view their own daily checkins"
    ON daily_checkins FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert or update their own daily checkins"
    ON daily_checkins FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 9. SAFETY EVENTS POLICIES (Admin / Service Role Only)
CREATE POLICY "Service role only access to safety telemetry"
    ON safety_events FOR ALL
    USING (auth.jwt() ->> 'role' = 'service_role');
