import { useNavigate } from 'react-router-dom';

export default function TermsPage() {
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
          Terms of Service
        </h1>
        <p style={{ color: '#64748b', marginBottom: 48 }}>Last updated: May 2025</p>

        {[
          {
            title: '1. Acceptance of Terms',
            body: 'By accessing and using InterviewAI OS ("the Service"), you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service. The Service is provided as an AI-powered interview preparation platform developed as part of an academic project at VinUniversity.',
          },
          {
            title: '2. Use of the Service',
            body: 'You may use the Service for personal, non-commercial interview preparation purposes. You agree not to misuse the Service, attempt to gain unauthorized access to any part of the platform, use the Service to generate harmful or misleading content, or violate any applicable laws or regulations.',
          },
          {
            title: '3. User Accounts',
            body: 'You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account. We reserve the right to terminate accounts that violate these terms.',
          },
          {
            title: '4. AI-Generated Content',
            body: 'The Service uses artificial intelligence to generate interview questions, feedback, and learning content. AI-generated content is provided for educational purposes only and should not be relied upon as professional career or legal advice. Accuracy of AI responses may vary.',
          },
          {
            title: '5. Intellectual Property',
            body: 'The Service and its original content, features, and functionality are owned by the InterviewAI OS team and are protected by applicable intellectual property laws. You retain ownership of any content you submit, and grant us a license to use it to provide and improve the Service.',
          },
          {
            title: '6. Limitation of Liability',
            body: 'The Service is provided "as is" without warranties of any kind. We are not liable for any indirect, incidental, or consequential damages arising from your use of the Service. As an academic project, the Service may experience downtime or interruptions without prior notice.',
          },
          {
            title: '7. Changes to Terms',
            body: 'We reserve the right to modify these terms at any time. Continued use of the Service after changes constitutes acceptance of the new terms. We will make reasonable efforts to notify users of significant changes.',
          },
          {
            title: '8. Contact',
            body: 'For questions about these Terms of Service, contact us at: nguyendatdtqn@gmail.com',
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
