import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RoleCard from '../../components/avatar/ui/RoleCard';
import { createSession } from '../../services/dashboard/api_dashboard';
import { useAuth } from '../../contexts/authContext';
import { useSubscription, PaywallModal } from '../../contexts/subscriptionContext';
import { useRegisterTour } from '../../contexts/tourContext.jsx';
import { useI18n } from '../../contexts/i18nContext.jsx';

const ZEN_TOUR_STEPS = [
  {
    selector: '[data-tour="zen-header"]',
    title: 'Zen Interview',
    description: 'Phỏng vấn thực tế không có gợi ý. 3 AI đóng vai HR, Tech Lead và Behavioural Interviewer sẽ phỏng vấn bạn đồng thời.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="zen-industry"]',
    title: 'Chọn ngành nghề',
    description: 'Chọn lĩnh vực bạn muốn phỏng vấn — Tech, AI, Marketing, Business, v.v. Mỗi ngành có bộ câu hỏi riêng.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="zen-roles"]',
    title: 'Chọn vị trí ứng tuyển',
    description: 'Chọn chính xác vị trí bạn nhắm đến. AI sẽ điều chỉnh câu hỏi theo role và seniority tương ứng.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="zen-difficulty"]',
    title: 'Mức độ khó',
    description: 'Junior — câu hỏi cơ bản. Mid-level — cân bằng lý thuyết và thực tế. Senior — câu hỏi chuyên sâu, yêu cầu kinh nghiệm.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="zen-duration"]',
    title: 'Thời lượng phỏng vấn',
    description: 'Chọn thời gian phù hợp: 15 phút để luyện nhanh, 30-45 phút cho phỏng vấn đầy đủ giống thực tế.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="zen-mode"]',
    title: 'Chế độ phỏng vấn',
    description: 'Voice: phỏng vấn bằng giọng nói giống thật. Text: trả lời bằng văn bản phù hợp khi không thể dùng mic.',
    placement: 'top',
  },
  {
    selector: '[data-tour="zen-start"]',
    title: 'Bắt đầu phỏng vấn',
    description: 'Khi đã sẵn sàng, nhấn Start để vào phòng phỏng vấn. Hệ thống sẽ kết nối 3 AI phỏng vấn viên ngay lập tức.',
    placement: 'top',
  },
];
import { History } from 'lucide-react';
import ZenReportHistoryModal from '../../components/avatar/ZenReportHistoryModal';
import CustomZenSetupModal from '../../components/avatar/interview/CustomZenSetupModal';
import { Sparkles } from 'lucide-react';

const INDUSTRIES = [
  // ... existing INDUSTRIES ...
  { icon: 'code', title: 'Tech / Software', description: 'Engineering, Product, Data' },
  { icon: 'smart_toy', title: 'AI / Machine Learning', description: 'NLP, CV, LLMs, MLOps' },
  { icon: 'cloud', title: 'Cloud / Platform', description: 'AWS, GCP, Azure, Infrastructure' },
  { icon: 'security', title: 'Cybersecurity', description: 'AppSec, DevSecOps, SOC' },
  { icon: 'gamepad', title: 'Gaming / Graphics', description: 'Game Dev, Unreal, Unity' },
  { icon: 'campaign', title: 'Marketing', description: 'Digital, Brand, Content' },
  { icon: 'business_center', title: 'Business', description: 'Management, Strategy, Ops' },
  { icon: 'edit_note', title: 'Custom', description: 'Enter your own role' },
];

const ROLES_BY_INDUSTRY = {
  tech: [
    { icon: 'web', title: 'Frontend Dev', description: 'React, Vue, CSS, Performance' },
    { icon: 'dns', title: 'Backend Dev', description: 'Node, Python, Go, APIs' },
    { icon: 'devices', title: 'Fullstack Dev', description: 'End-to-end, Microservices' },
    { icon: 'phone_android', title: 'Mobile Dev', description: 'React Native, Flutter, iOS, Android' },
    { icon: 'storage', title: 'Data Engineer', description: 'ETL, Pipelines, Spark, Kafka' },
    { icon: 'auto_graph', title: 'Data Scientist', description: 'ML, Stats, Python, TensorFlow' },
    { icon: 'query_stats', title: 'Data Analyst', description: 'SQL, Tableau, Excel, BI' },
    { icon: 'table_chart', title: 'BI Analyst', description: 'Dashboards, Analytics, Power BI' },
    { icon: 'settings', title: 'DevOps Engineer', description: 'CI/CD, Docker, Kubernetes' },
    { icon: 'cloud_sync', title: 'Cloud Engineer', description: 'AWS, Azure, GCP, Terraform' },
    { icon: 'shield', title: 'Site Reliability Eng', description: 'SRE, Monitoring, On-call' },
    { icon: 'computer', title: 'Systems Engineer', description: 'Linux, Networking, Bash' },
    { icon: 'memory', title: 'Embedded Engineer', description: 'C/C++, RTOS, Firmware' },
    { icon: 'precision_manufacturing', title: 'QA Engineer', description: 'Testing, Automation, Selenium' },
    { icon: 'architecture', title: 'Tech Lead', description: 'Architecture, Team Management' },
    { icon: 'manage_accounts', title: 'Engineering Manager', description: 'People, Process, Delivery' },
    { icon: 'construction', title: 'Solutions Architect', description: 'System Design, AWS Solutions' },
    { icon: 'hub', title: 'Platform Engineer', description: 'Developer Tools, Internal Platforms' },
    { icon: 'terminal', title: 'Site Engineer', description: 'Site Reliability, Infrastructure' },
    { icon: 'security', title: 'Security Engineer', description: 'AppSec, Penetration Testing' },
    { icon: 'biotech', title: 'MLOps Engineer', description: 'ML Pipelines, Model Serving' },
    { icon: 'share', title: 'API Developer', description: 'REST, GraphQL, gRPC, WebSocket' },
    { icon: 'database', title: 'Database Admin', description: 'PostgreSQL, MongoDB, Redis' },
    { icon: 'rocket_launch', title: 'Release Engineer', description: 'Deployments, Rollbacks, CI/CD' },
  ],
  ai: [
    { icon: 'psychology', title: 'ML Engineer', description: 'PyTorch, TensorFlow, Training' },
    { icon: 'text_fields', title: 'NLP Engineer', description: 'LLMs, Transformers, RAG' },
    { icon: 'visibility', title: 'Computer Vision Eng', description: 'CV, Object Detection, OCR' },
    { icon: 'smart_toy', title: 'AI Research Scientist', description: 'Papers, Research, Experiments' },
    { icon: 'robot', title: 'Robotics Engineer', description: 'ROS, SLAM, Control Systems' },
    { icon: 'auto_fix_high', title: 'Prompt Engineer', description: 'LLM Prompts, Fine-tuning' },
    { icon: 'insights', title: 'AI Product Manager', description: 'AI Strategy, Roadmap, Specs' },
    { icon: 'model_training', title: 'MLOps Specialist', description: 'ML Pipelines, Monitoring, A/B' },
    { icon: 'analytics', title: 'AI/ML Analyst', description: 'Model Evaluation, Data Analysis' },
    { icon: 'connect_without_contact', title: 'AI Infrastructure Eng', description: 'GPU Clusters, Distributed Training' },
  ],
  cloud: [
    { icon: 'cloud', title: 'AWS Engineer', description: 'EC2, S3, Lambda, ECS' },
    { icon: 'cloud_queue', title: 'Azure Engineer', description: 'Azure AD, VMs, Functions' },
    { icon: 'cloud_circle', title: 'GCP Engineer', description: 'GKE, BigQuery, Cloud Run' },
    { icon: 'lan', title: 'Platform Engineer', description: 'Internal Developer Platform' },
    { icon: 'dns', title: 'Network Engineer', description: 'VPC, VPN, Load Balancing' },
    { icon: 'storage', title: 'Storage Engineer', description: 'S3, Blob, Data Lakes' },
    { icon: 'monitoring', title: 'CloudOps Engineer', description: 'Cost, Monitoring, Optimization' },
    { icon: 'terraform', title: 'IaC Engineer', description: 'Terraform, Pulumi, Ansible' },
  ],
  security: [
    { icon: 'security', title: 'Application Security', description: 'SAST, DAST, Code Review' },
    { icon: 'bug_report', title: 'Penetration Tester', description: 'Ethical Hacking, Vuln Assessment' },
    { icon: 'monitor', title: 'SOC Analyst', description: 'SIEM, Incident Response, Alerts' },
    { icon: 'policy', title: 'Security Engineer', description: 'IAM, Zero Trust, Compliance' },
    { icon: 'lock', title: 'Cryptographer', description: 'Encryption, PKI, Protocols' },
    { icon: 'policy', title: 'Compliance Specialist', description: 'SOC2, ISO27001, GDPR' },
    { icon: 'cloud_sync', title: 'DevSecOps Engineer', description: 'Security in CI/CD, SHIFT-LEFT' },
    { icon: 'threat_detection', title: 'Threat Intelligence', description: 'Threat Hunting, OSINT' },
  ],
  gaming: [
    { icon: 'sports_esports', title: 'Game Developer', description: 'Unity, Unreal, C++, Gameplay' },
    { icon: 'animation', title: 'Graphics Programmer', description: 'OpenGL, Vulkan, Shaders' },
    { icon: '3d_rotation', title: 'Technical Artist', description: 'DCC Tools, Shader Graph' },
    { icon: 'videogame_asset', title: 'Gameplay Engineer', description: 'Physics, AI, Game Logic' },
    { icon: 'online_prediction', title: 'Backend for Games', description: 'Game Servers, Matchmaking' },
    { icon: 'casino', title: 'Casual Game Dev', description: 'Mobile, Hyper-casual, Ads' },
  ],
  marketing: [
    { icon: 'ads_click', title: 'Digital Marketer', description: 'SEO, SEM, Social Ads' },
    { icon: 'brush', title: 'Brand Manager', description: 'Branding, Positioning, Strategy' },
    { icon: 'edit', title: 'Content Strategist', description: 'Writing, Blogging, Copywriting' },
    { icon: 'public', title: 'PR / Communications', description: 'Media Relations, Crisis' },
  ],
  business: [
    { icon: 'manage_accounts', title: 'Business Analyst', description: 'Requirements, Process, SQL' },
    { icon: 'handshake', title: 'Consultant', description: 'Strategy, Advisory, Research' },
    { icon: 'production_quantity_limits', title: 'Operations Manager', description: 'Process, Logistics, KPI' },
    { icon: 'supervisor_account', title: 'HR Manager', description: 'Talent, Culture, Recruiting' },
    { icon: 'analytics', title: 'Product Manager', description: 'Roadmap, Specs, Prioritization' },
  ],
};

const DIFFICULTIES = ['Junior', 'Mid-level', 'Senior'];
const DURATIONS = [
  { value: 15, label: '15 min', questions: 5 },
  { value: 30, label: '30 min', questions: 8 },
  { value: 45, label: '45 min', questions: 12 },
];

function preferredLanguage(user) {
  if (user?.language) return user.language;
  if (typeof window === 'undefined') return 'vi';
  const value = window.localStorage.getItem('app_language') || 'vi';
  return ['vi', 'en', 'zh'].includes(value) ? value : 'vi';
}

/**
 * ZenSetup - Setup page for Zen Interview (no hints).
 * Select industry first, then role, difficulty, duration, mode.
 */
export default function ZenSetup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();
  const { canUse, recordUsage } = useSubscription();
  useRegisterTour(ZEN_TOUR_STEPS);
  const [showPaywall, setShowPaywall] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState(0);
  const [selectedRole, setSelectedRole] = useState(0);
  const [selectedDifficulty, setSelectedDifficulty] = useState(1);
  const [selectedDuration, setSelectedDuration] = useState(1);
  const [selectedMode, setSelectedMode] = useState('voice');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [rolesExpanded, setRolesExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [customIndustry, setCustomIndustry] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const DEFAULT_VISIBLE_ROLES = 6;

  const isCustomIndustry = selectedIndustry === INDUSTRIES.length - 1;

  const industryKeys = Object.keys(ROLES_BY_INDUSTRY);
  const currentIndustryKey = isCustomIndustry ? industryKeys[0] : industryKeys[selectedIndustry];
  const allRoles = ROLES_BY_INDUSTRY[currentIndustryKey] || [];

  // Define filters/categories based on industry
  const getFilters = () => {
    const base = [{ id: 'all', label: 'All' }];
    if (currentIndustryKey === 'tech') {
      return [...base,
      { id: 'dev', label: 'Development' },
      { id: 'data', label: 'Data' },
      { id: 'infra', label: 'Infrastructure' },
      { id: 'lead', label: 'Leadership' },
      { id: 'qa', label: 'QA & Security' },
      ];
    }
    if (currentIndustryKey === 'ai') {
      return [...base,
      { id: 'ml', label: 'ML/AI' },
      { id: 'research', label: 'Research' },
      { id: 'product', label: 'Product' },
      ];
    }
    if (currentIndustryKey === 'cloud') {
      return [...base,
      { id: 'cloud', label: 'Cloud Providers' },
      { id: 'infra', label: 'Infrastructure' },
      ];
    }
    if (currentIndustryKey === 'security') {
      return [...base,
      { id: 'appsec', label: 'AppSec' },
      { id: 'soc', label: 'SOC/Threat' },
      { id: 'compliance', label: 'Compliance' },
      ];
    }
    if (currentIndustryKey === 'gaming') {
      return [...base,
      { id: 'dev', label: 'Development' },
      { id: 'graphics', label: 'Graphics' },
      ];
    }
    return base;
  };

  // Role mapping to filters
  const getRoleFilter = (roleTitle) => {
    const title = roleTitle.toLowerCase();
    if (currentIndustryKey === 'tech') {
      if (title.includes('frontend') || title.includes('backend') || title.includes('fullstack') || title.includes('mobile') || title.includes('embedded') || title.includes('api')) return 'dev';
      if (title.includes('data') || title.includes('bi') || title.includes('database')) return 'data';
      if (title.includes('devops') || title.includes('cloud') || title.includes('sre') || title.includes('systems') || title.includes('platform') || title.includes('release') || title.includes('site eng')) return 'infra';
      if (title.includes('lead') || title.includes('manager') || title.includes('architect')) return 'lead';
      if (title.includes('qa') || title.includes('security') || title.includes('mlops')) return 'qa';
    }
    if (currentIndustryKey === 'ai') {
      if (title.includes('ml') || title.includes('nlp') || title.includes('computer vision') || title.includes('mlops') || title.includes('infrastructure')) return 'ml';
      if (title.includes('research') || title.includes('robotics') || title.includes('prompt')) return 'research';
      if (title.includes('product') || title.includes('analyst')) return 'product';
    }
    if (currentIndustryKey === 'cloud') {
      if (title.includes('aws') || title.includes('azure') || title.includes('gcp')) return 'cloud';
      if (title.includes('platform') || title.includes('network') || title.includes('storage') || title.includes('iac') || title.includes('cloudops')) return 'infra';
    }
    if (currentIndustryKey === 'security') {
      if (title.includes('application') || title.includes('penetration') || title.includes('devsecops')) return 'appsec';
      if (title.includes('soc') || title.includes('threat') || title.includes('cryptographer')) return 'soc';
      if (title.includes('compliance') || title.includes('security eng')) return 'compliance';
    }
    if (currentIndustryKey === 'gaming') {
      if (title.includes('developer') || title.includes('gameplay') || title.includes('casual') || title.includes('backend')) return 'dev';
      if (title.includes('graphics') || title.includes('technical artist')) return 'graphics';
    }
    return 'all';
  };

  // Filter roles based on search and category
  const filteredRoles = allRoles.filter(role => {
    const matchesSearch = role.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'all' || getRoleFilter(role.title) === activeFilter;
    return matchesSearch && matchesFilter;
  });

  // Start Zen Interview with Full Interview mode (3 agents)
  const handleStart = async () => {
    if (!canUse('zen')) { setShowPaywall(true); return; }
    setError('');
    setLoading(true);
    try {
      let role, industry;

      if (isCustomIndustry) {
        // Custom mode: use user input
        role = customRole.trim() || null;
        industry = customIndustry.trim() || 'Technology';

        if (!role) {
          throw new Error('Please enter a role for the interview');
        }
      } else {
        // Preset mode: use selected role
        role = allRoles[selectedRole];
        if (!role) {
          throw new Error('Please select a role');
        }
      }

      // Map difficulty index to string
      const difficultyMap = ['junior', 'mid-level', 'senior'];
      const difficulty = difficultyMap[selectedDifficulty] || 'mid-level';

      // Map industry for backend
      const industryMap = {
        tech: 'Technology',
        ai: 'Technology',
        cloud: 'Technology',
        security: 'Technology',
        gaming: 'Gaming',
        marketing: 'Marketing',
        business: 'Business',
      };

      // Build JD text from role info
      const jdText = isCustomIndustry ? customRole : `${role.title} - ${role.description}`;
      const roleTitle = isCustomIndustry ? customRole : role.title;
      const industryValue = isCustomIndustry ? industry : (industryMap[currentIndustryKey] || 'Technology');

      // Create session for Full Interview (3 agents)
      const session = await createSession({
        user_id: user?.user_id,
        candidate_name: user?.full_name || 'User',
        target_role: roleTitle,
        target_industry: industryValue,
        language: preferredLanguage(user),
        mode: 'mock', // Full interview mode with 3 agents
        difficulty: difficulty,
        jd_text: jdText,
        practice_topics: [],
        max_duration_min: DURATIONS[selectedDuration].value,
        max_questions: DURATIONS[selectedDuration].questions,
        cv_profile: user?.cv_profile || {},
        cv_summary: user?.cv_summary || '',
        cv_strengths: user?.cv_strengths || [],
        cv_growth_areas: user?.cv_growth_areas || [],
        cv_highlights: user?.cv_highlights || [],
        cv_doc_id: null,
        cv_filename: null,
      });

      recordUsage('zen');
      const route = selectedMode === 'text'
        ? `/zen-text-interview/${session.session_id}`
        : `/zen-meet-interview/${session.session_id}`;
      navigate(route, {
        state: {
          interviewMode: selectedMode,
          difficulty: difficulty,
          industry: industryValue,
          role: roleTitle,
        }
      });
    } catch (err) {
      setError(err.message || 'Cannot start interview. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Reset when industry changes
  const handleIndustryChange = (i) => {
    setSelectedIndustry(i);
    setSelectedRole(0);
    setSearchQuery('');
    setActiveFilter('all');
    setRolesExpanded(false);
  };

  // Reset expansion when filter changes
  const handleFilterChange = (filterId) => {
    setActiveFilter(filterId);
    setRolesExpanded(false);
  };

  // Reset expansion when search changes
  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setRolesExpanded(false);
  };

  const filters = getFilters();

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 md:py-16 surface-mist rounded-[32px] border border-outline-variant/60 shadow-[0_24px_60px_rgba(12,35,64,0.08)]">
      {/* Header */}
      <header data-tour="zen-header" className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-h1 font-heading font-bold text-on-surface mb-2">Zen Interview</h1>
          <p className="text-body-lg text-on-surface-variant max-w-2xl">
            {t('A real interview simulation without hints or guidance. Test your skills under realistic conditions.')}
          </p>
        </div>
        <button
          onClick={() => setShowHistory(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-outline-variant bg-surface/90 text-on-surface hover:bg-surface-container hover:border-primary/30 transition-all shadow-sm group self-start md:self-center"
        >
          <History size={18} className="text-primary group-hover:scale-110 transition-transform" />
          <span className="text-body-sm font-semibold">{t('View report history')}</span>
        </button>
      </header>

      <div className="space-y-12">
        {/* Industry Selection */}
        <section data-tour="zen-industry">
          <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">{t('Select Industry')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {INDUSTRIES.map((industry, i) => (
              <button
                key={industry.title}
                onClick={() => {
                  setSelectedIndustry(i);
                  setSelectedRole(0);
                  setSearchQuery('');
                  setActiveFilter('all');
                  setRolesExpanded(false);
                }}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${selectedIndustry === i
                    ? 'bg-primary/5 border-primary text-primary selection-glow'
                    : 'bg-surface/90 border-outline-variant hover:border-outline text-on-surface shadow-sm'
                  }`}
              >
                <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {industry.icon}
                </span>
                <span className="text-xs font-medium text-center">{industry.title}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Custom Role Form */}
        {isCustomIndustry && (
          <section className="animate-fadeIn">
            <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">{t('Custom Interview Setup')}</h2>
            <div className="bg-surface/90 border border-outline-variant rounded-2xl p-6 space-y-4 shadow-soft">
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-2">
                  {t('Target Role')} <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Senior Product Manager, DevOps Lead..."
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  className="w-full px-4 py-3 bg-surface border border-outline-variant rounded-xl text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors shadow-sm"
                />
                <p className="text-xs text-on-surface-variant mt-1">
                  {t('Enter the specific job role you want to practice interviewing for')}
                </p>
              </div>
              <div>
                <label className="block text-body-sm font-medium text-on-surface mb-2">
                  {t('Industry / Field')}
                </label>
                <input
                  type="text"
                  placeholder="e.g., FinTech, Healthcare, E-commerce..."
                  value={customIndustry}
                  onChange={(e) => setCustomIndustry(e.target.value)}
                  className="w-full px-4 py-3 bg-surface border border-outline-variant rounded-xl text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors shadow-sm"
                />
                <p className="text-xs text-on-surface-variant mt-1">
                  {t('Optional: Specify the industry context for more relevant questions')}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Role Selection */}
        {!isCustomIndustry && (
          <div data-tour="zen-roles">
            <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">
              {t('Select Role')} <span className="text-body-sm text-on-surface-variant font-normal ml-2">{t('for')} {INDUSTRIES[selectedIndustry].title}</span>
            </h2>

            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              {/* Search Input */}
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                  <span className="material-symbols-outlined">search</span>
                </span>
                <input
                  type="text"
                  placeholder={t('Search roles...')}
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => handleSearchChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="flex gap-2 flex-wrap">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => handleFilterChange(filter.id)}
                    className={`px-3 py-2 rounded-lg text-body-sm font-medium transition-colors ${activeFilter === filter.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container border border-outline-variant'
                      }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Results count */}
            <div className="flex items-center justify-between mb-4">
              <span className="text-body-sm text-on-surface-variant">
                {filteredRoles.length} {filteredRoles.length !== 1 ? t('roles found') : t('role found')}
              </span>
              {filteredRoles.length > DEFAULT_VISIBLE_ROLES && (
                <button
                  onClick={() => setRolesExpanded(!rolesExpanded)}
                  className="flex items-center gap-1 text-body-sm text-primary hover:text-primary-hover font-medium transition-colors"
                >
                  <span>{rolesExpanded ? t('Show less') : `+${filteredRoles.length - DEFAULT_VISIBLE_ROLES}`}</span>
                  <span className="material-symbols-outlined text-sm">
                    {rolesExpanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
              )}
            </div>

            {/* Role Grid */}
            {filteredRoles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(rolesExpanded ? filteredRoles : filteredRoles.slice(0, DEFAULT_VISIBLE_ROLES)).map((role, i) => {
                  const originalIndex = allRoles.findIndex(r => r.title === role.title);
                  return (
                    <RoleCard
                      key={role.title}
                      {...role}
                      selected={selectedRole === originalIndex}
                      onClick={() => setSelectedRole(originalIndex)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-surface-container-lowest rounded-xl">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">search_off</span>
                <p className="text-body-md text-on-surface-variant">{t('No roles match your search')}</p>
                <button
                  onClick={() => { handleSearchChange(''); setActiveFilter('all'); }}
                  className="mt-2 text-body-sm text-primary hover:underline"
                >
                  {t('Clear filters')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Difficulty */}
        <section data-tour="zen-difficulty">
          <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">{t('Difficulty Level')}</h2>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-1 inline-flex w-full sm:w-auto shadow-sm">
            {DIFFICULTIES.map((level, i) => (
              <button
                key={level}
                onClick={() => setSelectedDifficulty(i)}
                className={`flex-1 sm:w-32 py-2.5 px-4 rounded-lg text-body-sm font-medium transition-colors ${selectedDifficulty === i
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container'
                  }`}
              >
                {level}
              </button>
            ))}
          </div>
        </section>

        {/* Duration */}
        <section data-tour="zen-duration">
          <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">{t('Interview Duration')}</h2>
          <div className="flex gap-3">
            {DURATIONS.map((dur, i) => (
              <button
                key={dur.value}
                onClick={() => setSelectedDuration(i)}
                className={`flex-1 sm:flex-none sm:w-32 py-3 px-6 rounded-xl border transition-all text-center ${selectedDuration === i
                    ? 'bg-primary/5 border-primary text-primary shadow-sm'
                    : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-outline'
                  }`}
              >
                <div className="text-body-lg font-semibold">{dur.label}</div>
                <div className="text-xs text-on-surface-variant">{dur.questions} {t('questions')}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Mode Toggle */}
        <section data-tour="zen-mode">
          <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">{t('Interview Mode')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onClick={() => setSelectedMode('voice')}
              className={`bg-surface-container-lowest rounded-xl p-4 flex items-center gap-4 cursor-pointer relative ${selectedMode === 'voice'
                  ? 'border-2 border-primary shadow-soft'
                  : 'border border-outline-variant hover:border-outline hover:shadow-sm'
                } transition-all`}
            >
              {selectedMode === 'voice' && (
                <div className="absolute top-2 right-2 text-primary">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>radio_button_checked</span>
                </div>
              )}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${selectedMode === 'voice' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                <span className="material-symbols-outlined">mic</span>
              </div>
              <div>
                <h4 className="text-body-md font-semibold text-on-surface">{t('Voice Interview')}</h4>
                <p className="text-body-sm text-on-surface-variant text-xs mt-1">{t('Realistic spoken interaction')}</p>
              </div>
            </div>
            <div
              onClick={() => setSelectedMode('text')}
              className={`bg-surface-container-lowest rounded-xl p-4 flex items-center gap-4 cursor-pointer relative ${selectedMode === 'text'
                  ? 'border-2 border-primary shadow-soft'
                  : 'border border-outline-variant hover:border-outline hover:shadow-sm'
                } transition-all group`}
            >
              {selectedMode === 'text' && (
                <div className="absolute top-2 right-2 text-primary">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>radio_button_checked</span>
                </div>
              )}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${selectedMode === 'text' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant group-hover:text-primary'} transition-colors`}>
                <span className="material-symbols-outlined">keyboard</span>
              </div>
              <div>
                <h4 className="text-body-md font-medium text-on-surface group-hover:text-primary transition-colors">{t('Text-based Interview')}</h4>
                <p className="text-body-sm text-on-surface-variant text-xs mt-1">{t('Chat-based Q&A style')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Start Button */}
        <div data-tour="zen-start" className="pt-6 mt-4 border-t border-outline-variant/30 flex justify-end">
          {error && (
            <div className="mr-auto self-center text-body-sm text-error">
              {error}
            </div>
          )}
          <button
            onClick={() => setIsCustomModalOpen(true)}
            className="mr-3 bg-surface-container-highest hover:bg-surface-container-high text-on-surface text-body-lg px-6 py-4 rounded-xl shadow-sm transition-all flex items-center gap-2 font-medium border border-outline-variant hover:border-primary/50 group"
          >
            <Sparkles size={20} className="text-primary group-hover:animate-pulse" />
            {t('Custom Setup')}
          </button>
          <button
            onClick={handleStart}
            disabled={loading}
            className="bg-primary hover:bg-on-primary-fixed-variant disabled:opacity-60 disabled:cursor-not-allowed text-on-primary text-body-lg px-8 py-4 rounded-xl shadow-sm transition-colors duration-200 flex items-center gap-2 font-medium"
          >
            {loading ? t('Starting...') : t('Start Zen Interview')}
            <span className="material-symbols-outlined text-xl">{loading ? 'hourglass_empty' : 'arrow_forward'}</span>
          </button>
        </div>
      </div>

      {/* Custom Setup Modal */}
      <CustomZenSetupModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
      />

      {/* History Modal */}
      {showHistory && (
        <ZenReportHistoryModal onClose={() => setShowHistory(false)} />
      )}

      {showPaywall && <PaywallModal type="zen" onClose={() => setShowPaywall(false)} />}
    </div>
  );
}
