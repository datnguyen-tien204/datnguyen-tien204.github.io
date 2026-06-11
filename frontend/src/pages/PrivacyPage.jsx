import { useNavigate } from 'react-router-dom';

export default function PrivacyPage() {
  const navigate = useNavigate();
  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '64px 24px' }}>
        <button
          onClick={() => navigate(-1)}
          style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: 14, marginBottom: 32, padding: 0 }}
        >
          ← Back
        </button>

        <h1 style={{ fontSize: 36, fontWeight: 700, marginBottom: 8, background: 'linear-gradient(135deg,#0d9488,#2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Privacy Policy
        </h1>
        <p style={{ color: '#64748b', marginBottom: 48 }}>Last updated: May 15, 2026</p>

        {[
          {
            title: '1. Information We Collect',
            body: 'We collect information you provide directly to us, such as your name, email address, and profile information when you create an account or sign in via Google or GitHub OAuth. We also collect usage data including interview session logs, practice records, and learning progress to improve your experience.',
          },
          {
            title: '2. How We Use Your Information',
            body: 'We use the information we collect to provide, maintain, and improve our AI-powered interview preparation services; personalize your learning experience; send you technical notices and support messages; and analyze usage patterns to enhance platform performance. We do not use your data for advertising purposes.',
          },
          {
            title: '3. Google API Services User Data Policy',
            body: "InterviewAI's use and transfer of information received from Google APIs to any other app will adhere to Google API Services User Data Policy, including the Limited Use requirements. We use Google OAuth solely to authenticate users and retrieve basic profile information (name, email address, profile picture). We do not request access to your Google Drive, Gmail, Calendar, or any other Google services beyond authentication. Google user data is not shared with third parties, not used for advertising, and not used for any purpose other than enabling you to sign in and use InterviewAI.",
          },
          {
            title: '4. Data Storage',
            body: 'Your data is stored securely on servers located in Vietnam. Interview recordings and session data are stored temporarily and may be deleted after 90 days of inactivity. We use industry-standard encryption (TLS 1.2+) to protect your data in transit and AES-256 at rest.',
          },
          {
            title: '5. Third-Party Services',
            body: 'We use third-party services including Google OAuth and GitHub OAuth for authentication, Groq for speech-to-text processing, and cloud providers for infrastructure. These services have their own privacy policies. Links: Google Privacy Policy — https://policies.google.com/privacy',
          },
          {
            title: '6. Data Sharing',
            body: 'We do not sell, trade, or otherwise transfer your personal information to third parties. We may share anonymized, aggregated data for research purposes. We may disclose information when required by law or to protect our rights.',
          },
          {
            title: '7. Your Rights',
            body: 'You have the right to access, correct, or delete your personal data at any time. You may request deletion of your account and all associated data by contacting us. Upon deletion, your personal data will be permanently removed from our systems within 30 days.',
          },
          {
            title: '8. Contact Us',
            body: 'If you have questions about this Privacy Policy or wish to exercise your data rights, please contact us at: nguyendatdtqn@gmail.com | InterviewAI OS — a20-app-073.me',
          },
        ].map(({ title, body }) => (
          <section key={title} style={{ marginBottom: 36 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: '#f1f5f9', marginBottom: 10 }}>{title}</h2>
            <p style={{ color: '#94a3b8', lineHeight: 1.8, margin: 0 }}>{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
