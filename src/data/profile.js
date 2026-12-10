// All content on the site comes from this file. Source of truth: the CV and research portfolio.
// Do not add experimental numbers from unpublished work here.

export const ME = 'Nguyen, T.-D.';

export const profile = {
  name: 'Tien-Dat Nguyen',
  tagline: 'Researcher in Computer Vision, Multimodal Models, and Foundation Models',
  photo: '/images/profile.jpg',
  affiliation: ['AI R&D, VinSpace (Vingroup)', 'Vision and Learning Laboratory (VAL)'],
  location: 'Vietnam',
  email: 'nguyendatdtqn@gmail.com',
  links: [
    { label: 'Email', url: 'mailto:nguyendatdtqn@gmail.com' },
    { label: 'CV', url: '/cv.pdf' },
    { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=mtr7I-AAAAAJ&hl=en' },
    { label: 'GitHub', url: 'https://github.com/datnguyen-tien204' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/dat-nguyentien204' },
  ],
};

export const bio = [
  'I am an AI research and development engineer at <b>VinSpace (Vingroup)</b>, where I work on an Earth observation foundation model for SAR and optical imagery and lead the landslide mapping task. I received my B.Sc. in Computer Science from <b>Hung Yen University of Technology and Engineering</b> (GPA 3.80/4.00), and I continue research at the <b>Vision and Learning Laboratory (VAL)</b> as a research collaborator and mentor.',
  'My research asks how vision systems stay reliable when the world is imperfect: bad weather, failing sensors, tiny objects, and cloud-covered ground. I began with image-to-image translation, studying how illumination and haze change what a model sees (CR-Net, PT-Net, RotEx). This led me to small-object detection (YOLOv12-NAE) and then to robustness in end-to-end driving.',
  'I look for the precise reason a model fails, design a fix for that cause, and release code and models openly. My long-term goal is AI that serves the community: safer driving under adverse weather, faster detection of people in disaster scenes, and satellite-based landslide and flood mapping that supports search and relief in Vietnam.',
];

export const interests = [
  'Robust end-to-end autonomous driving under adverse weather and sensor failure',
  'Small- and tiny-object detection',
  'World models and foundation models for Earth observation (SAR and optical imagery)',
  'Efficient neural architectures',
];

export const news = [
  { date: 'Nov 2026', text: 'Started new projects on weather- and failure-robust end-to-end driving (<b>WIPER</b>, <b>TSEA</b>) and tiny-object detection (<b>MicroSight</b>).' },
  { date: 'Jul 2026', text: 'Joined <b>VinSpace (Vingroup)</b> as an AI research and development engineer, working on an Earth observation foundation model for SAR and optical imagery and leading the landslide mapping task.' },
  { date: 'Jul 2026', text: '<b>YOLOv12-NAE</b> at CITA 2026, Ha Long, Vietnam (July 19–20).' },
  { date: 'May 2026', text: 'Started an AI developer internship at <b>VinSmartFuture</b> through the VinUniversity AI in Action program, working on voice processing and conversational AI agents.' },
  { date: 'Feb 2026', text: 'Started the <b>AI in Action</b> program at <b>VinUniversity</b>.' },
  { date: 'Dec 2025', text: 'Received the Certificate of Merit for Contributions to Provincial Innovation from the Hung Yen Department of Science and Technology.' },
  { date: 'Nov 2025', text: 'Joined <b>AI Academy Vietnam</b> as an AI engineer, working on VLMs, OCR, object detection, and multi-object tracking for document understanding and visual analysis.' },
  { date: 'Jun 2025', text: 'Started an AI research internship at the Institute of IT, <b>Academy of Military Science and Technology</b>, evaluating UAV-based detection of small targets in complex aerial scenes.' },
  { date: 'Feb 2025', text: 'Second Prize, University Start-up Competition.' },
  { date: 'Nov 2024', text: 'Our stink bug detection paper was presented at <b>ICTA 2024</b> at Hung Vuong University in Viet Tri, Phu Tho, Vietnam (November 16–17).' },
  { date: 'Jan 2024', text: 'Second Prize, University Start-up Competition.' },
  { date: 'Sep 2023', text: 'Joined the <b>Vision and Learning Laboratory (VAL)</b> as an early member during its establishment.' },
  { date: 'Dec 2022', text: 'Joined <b>Alpha Laboratory</b> at Hung Yen University of Technology and Engineering for exploratory research on vision-language models and large language models.' },
];

export const ongoing = [
  {
    title: 'WIPER: Weather-Robust Camera Planning for End-to-End Driving',
    meta: 'Nov 2026 – present · NAVSIM v2',
    text: 'Analyzing why a strong camera-based planner fails in bad weather, and designing lightweight residual adapters inside its frozen encoder, trained by self-distillation from clean images without labels or an external teacher.',
  },
  {
    title: 'TSEA: Robust Trajectory Scoring under Camera Failure',
    meta: 'Nov 2026 – present · NAVSIM',
    text: 'How black, frozen, or occluded cameras break trajectory scoring in a frozen end-to-end planner; a plug-in module that weighs perception, a gated memory of healthy frames, and map geometry for each candidate trajectory.',
  },
  {
    title: 'MicroSight: Tiny-Object Detection for Drone Imagery',
    meta: 'Nov 2026 – present · VisDrone',
    text: 'Why lightweight YOLO detectors miss tiny objects (missing positive anchors, early downsampling in the stem), and label-assignment and stem changes that keep the pretrained weights unchanged.',
  },
  {
    title: 'Earth Observation Foundation Model, VinSpace',
    meta: 'Jul 2026 – present',
    text: 'A shared foundation model for SAR and optical imagery with task heads for landslide, flood, and change detection. I lead the landslide task (SAR pre/post-event segmentation on Sen12Landslides).',
  },
];

export const publications = [
  {
    title: 'YOLOv12-NAE: Narrow Attention Enhancement for Small Object Detection',
    topic: 'Detection',
    authors: ['Nguyen, V.-H.', ME, 'Tran, D.-T.-H.', 'Nguyen, T.-V.-A.', 'Hoang, T.-H.', 'Do, T.-K.', 'Hoang, Q.-V.', 'Le, T.-H.'],
    venue: '15th Conference on Information Technology and its Applications (CITA 2026), Ha Long, Vietnam',
    status: 'Accepted',
    year: 2026,
    desc: 'A four-scale pyramid with a high-resolution branch, CBAM attention, and a distribution-based head for detecting people in UAV disaster imagery.',
    links: [{ label: 'Code', url: 'https://github.com/val-utehy/YOLOv12-NAE' }],
  },
  {
    title: 'A Comparison of Semantic Segmentation Approaches for Pothole Detection',
    topic: 'Segmentation',
    authors: ['Pham, T.-H.', 'Tran, D.-T.-H.', 'Giang, T.-H.', 'Nguyen, T.-K.', ME, 'Le, T.-H.'],
    venue: 'International Conference on Smart Technology in Industry 4.0 (STAIS 2025)',
    year: 2025,
  },
  {
    title: 'An Efficient Approach for Stink Bug Detection',
    topic: 'Detection',
    authors: ['Le, T.-H.', 'Tran, D.-T.-H.', 'Hoang, Q.-V.', 'Nguyen, D.-T.-A.', 'Nguyen, C.-T.', ME, 'Nguyen, V.-A.', 'Nguyen, T.-K.'],
    venue: 'International Conference on Advances in Information and Communication Technology (ICTA 2024), Lecture Notes in Networks and Systems, vol. 1205, pp. 745–752, Springer',
    year: 2025,
    links: [{ label: 'Paper', url: 'https://doi.org/10.1007/978-3-031-80943-9_79' }],
  },
  {
    title: 'Application of Machine Learning in Image Recognition to Detect Some Abnormalities in the Examination Rooms',
    topic: 'Recognition',
    authors: [ME, 'Nguyen, T.-P.', 'Pham, M.-C.'],
    venue: 'Journal of Applied Science and Technology, 40, 27–32',
    year: 2023,
  },
];

export const manuscripts = [
  {
    title: 'RotEx: A Rotational Expert Network for Realistic Scene Illumination Variation Synthesis',
    topic: 'Generative',
    authors: [ME, 'Le, T.-H.', 'Hoang, Q.-V.'],
    status: 'In preparation',
    note: 'First author; code and checkpoints released',
    desc: 'Re-renders one driving scene across the full 24-hour cycle using FLUX latents, a depth prior, and a time-gated mixture of experts, distilled for one-step generation.',
    links: [
      { label: 'Code', url: 'https://github.com/val-utehy/RotEx' },
      { label: 'Models', url: 'https://huggingface.co/val-utehy/RotEx' },
    ],
  },
  {
    title: 'CR-Net: A Continuous Rendering Network for Enhancing Processing in Low-Light Environments',
    topic: 'Generative',
    authors: ['Le, T.-H.', ME, 'Nguyen, T.-K.', 'Hoang, Q.-V.'],
    status: 'In preparation',
    note: 'Target: IEEE Transactions on Image Processing',
    desc: 'A hierarchical Transformer with AdaIN residual blocks that generates controllable day-to-night variations for data augmentation in detection and driving.',
    links: [
      { label: 'Code', url: 'https://github.com/val-utehy/CR-Net' },
      { label: 'Models', url: 'https://huggingface.co/val-utehy/CR-Net' },
    ],
  },
  {
    title: 'PT-Net: A Physics-Aware Transformer Network for Arbitrary Haze Rendering',
    topic: 'Generative',
    authors: ['Le, T.-H.', 'Nguyen, T.-K.', ME, 'Hoang, Q.-V.'],
    status: 'In preparation',
    note: 'Target: Engineering Applications of Artificial Intelligence',
    desc: 'Combines a depth prior and Transformer features with the atmospheric scattering model to render fog, dust, and sandstorm effects at a controllable density.',
    links: [
      { label: 'Code', url: 'https://github.com/val-utehy/PT-Net' },
      { label: 'Models', url: 'https://huggingface.co/val-utehy/PT-Net' },
    ],
  },
  {
    title: 'From YOLOv1 to YOLO11: A Comprehensive Review of YOLO Models',
    topic: 'Survey',
    authors: [ME, 'Nguyen, T.-K.'],
    status: 'In preparation',
  },
];

export const projects = [
  { title: 'Vietnamese Text-to-Image Retrieval', year: '2025', text: 'CLIP-style retrieval with Swin Transformer and PhoBERT encoders, contrastive training on UIT-ViLC and UIT-EVJVQA, and FAISS search.', url: 'https://github.com/datnguyen-tien204/End2End-Image-Retrieval-for-Vietnamese' },
  { title: 'DMS-ADAS: Driver Monitoring and Driver Assistance', year: '2025', text: 'Real-time drowsiness, gaze, head-pose, and distraction monitoring combined with lane, vehicle, and traffic-sign detection.', url: 'https://github.com/datnguyen-tien204/DMS-ADAS' },
  { title: 'VAL-AutoLabelImg', year: '2024', text: 'LabelImg extended with automatic annotation using YOLOv8–v10 and RT-DETR for building detection datasets.', url: 'https://github.com/datnguyen-tien204/VAL-AutoLabelImg' },
];

export const experience = [
  { org: 'VinSpace — Vingroup', role: 'AI Research & Development, Earth Observation', date: 'Jul 2026 – present', text: 'Earth observation foundation model for SAR and optical imagery; lead of the landslide task; inference optimization and edge deployment with NVIDIA Jetson and TensorRT.' },
  { org: 'VinSmartFuture', role: 'AI Developer Intern', date: 'May 2026 – present', text: 'Internship through the VinUniversity AI in Action program. Voice processing and conversational AI agents.' },
  { org: 'AI Academy Vietnam', role: 'AI Engineer', date: 'Nov 2025 – Jun 2026', text: 'R&D across VLMs, OCR, object detection, and multi-object tracking; multimodal pipelines for document understanding and visual analysis.' },
  { org: 'Institute of IT, Academy of Military Science and Technology', role: 'AI Research Intern', date: 'Jun – Nov 2025', text: 'UAV-based detection of small targets in complex aerial scenes; dataset preparation, annotation, augmentation, and efficiency analysis.' },
  { org: 'Vision and Learning Laboratory (VAL), Hung Yen University of Technology and Engineering', role: 'Early Member, Research Collaborator & Mentor', date: 'Sep 2023 – present', text: 'Joined during the laboratory’s establishment. Research on illumination and haze synthesis, small-object detection, and robust end-to-end driving; mentoring junior members.' },
  { org: 'Alpha Laboratory, Hung Yen University of Technology and Engineering', role: 'Research in AI and Machine Learning', date: 'Dec 2022 – Aug 2023', text: 'Exploratory research on vision-language models and large language models.' },
];

export const education = [
  { org: 'Hung Yen University of Technology and Engineering', role: 'B.Sc. in Computer Science · GPA 3.80/4.00', date: '2022 – 2026' },
  { org: 'VinUniversity', role: 'AI in Action — short course in applied artificial intelligence, with an industry internship at VinSmartFuture', date: 'Feb – Jun 2026' },
];

export const awards = [
  { date: '2025', text: 'Certificate of Merit for Contributions to Provincial Innovation, Hung Yen Department of Science and Technology' },
  { date: '2024, 2025', text: 'Second Prize, University Scientific Research Competition' },
  { date: '2024, 2025', text: 'Second Prize, University Start-up Competition' },
  { date: '2023', text: 'Start-up Incentive Award' },
  { date: '2023 – 2026', text: 'Top 20 IT Students' },
];
