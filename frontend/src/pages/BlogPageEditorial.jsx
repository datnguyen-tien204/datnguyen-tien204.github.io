import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Search } from 'lucide-react';

const posts = [
  {
    tag: 'Interview Ops',
    title: 'Khi phỏng vấn không còn là một cuộc hẹn, mà là một hệ thống học hỏi',
    excerpt: 'Cách các đội tuyển dụng hiện đại biến từng vòng phỏng vấn thành dữ liệu rõ ràng hơn, công bằng hơn và dễ hành động hơn.',
    image: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=900&h=620&q=82&fit=crop&crop=faces',
    read: '7 min read',
  },
  {
    tag: 'Candidate Experience',
    title: 'Ứng viên nhớ cảm giác được lắng nghe lâu hơn nhớ câu hỏi khó',
    excerpt: 'Một trải nghiệm AI interview tốt không bắt chước con người một cách máy móc; nó tạo nhịp để ứng viên nói thật hơn.',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=900&h=620&q=82&fit=crop&crop=face',
    read: '5 min read',
  },
  {
    tag: 'Analytics',
    title: 'Từ điểm số đến quyết định: đọc dashboard tuyển dụng như một câu chuyện',
    excerpt: 'Điểm kỹ năng, tín hiệu giao tiếp và độ phù hợp văn hóa chỉ hữu ích khi chúng giúp hiring team thống nhất bước tiếp theo.',
    image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=900&h=620&q=82&fit=crop&crop=faces',
    read: '8 min read',
  },
];

export default function BlogPageEditorial() {
  return (
    <main className="blog-page">
      <nav className="blog-nav">
        <Link to="/" className="blog-brand">
          <img src="/InterviewAI_Logo.png" alt="InterviewAI" />
          <span>InterviewAI</span>
        </Link>
        <div className="blog-nav-links">
          <Link to="/">Home</Link>
          <Link to="/auth">Dùng thử</Link>
        </div>
      </nav>

      <section className="blog-hero">
        <div className="blog-kicker">InterviewAI Journal</div>
        <h1>Những câu chuyện phía sau một quy trình tuyển dụng tốt hơn.</h1>
        <p>
          Góc nhìn thực tế về AI interview, candidate experience, analytics và cách đội ngũ tuyển dụng ra quyết định với nhiều ngữ cảnh hơn.
        </p>
        <div className="blog-search">
          <Search size={18} />
          <span>Browse hiring systems, AI interviews, screening, and analytics</span>
        </div>
      </section>

      <section className="blog-feature">
        <img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200&h=720&q=84&fit=crop&crop=faces" alt="Hiring team discussion" />
        <div>
          <div className="blog-kicker">Featured essay</div>
          <h2>AI tốt nhất trong tuyển dụng là AI làm đội ngũ nói chuyện với nhau rõ hơn.</h2>
          <p>
            Không phải mọi thứ đều cần tự động hóa. Phần giá trị nhất là biến dữ liệu rời rạc thành một cuộc thảo luận công bằng, có bằng chứng và tôn trọng ứng viên.
          </p>
          <Link to="/auth" className="blog-feature-link">Start building your workflow <ArrowRight size={18} /></Link>
        </div>
      </section>

      <section className="blog-grid">
        {posts.map((post) => (
          <article className="blog-card" key={post.title}>
            <img src={post.image} alt="" />
            <div className="blog-card-body">
              <div className="blog-meta"><span>{post.tag}</span><span><Clock size={14} /> {post.read}</span></div>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
              <a href="#" aria-label={post.title}>Read story <ArrowRight size={16} /></a>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
