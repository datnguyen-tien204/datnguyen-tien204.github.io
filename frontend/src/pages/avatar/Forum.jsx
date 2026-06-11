import { useState, useEffect, useRef } from 'react';
import { Plus, Search, Clock, ThumbsUp, MessageCircle, X, Send, Reply, Lock, ChevronLeft, Share2 } from 'lucide-react';
import { getForumThreads, getForumThread, createForumThread, createForumReply, voteForumItem } from '../../services/api';

const MOCK_THREADS = [
  {
    id: '1',
    title: 'How to prepare for system design interviews in 2024?',
    content: 'I\'ve been preparing for system design interviews but I\'m not sure where to start. Should I focus on specific topics like scalable systems, databases, or load balancing first? Any recommended resources?',
    author: { id: 'u1', name: 'Sarah Chen', avatar: null },
    created_at: '2024-01-15T14:30:00Z',
    upvotes: 42,
    reply_count: 3,
    tags: ['system-design', 'interview-prep'],
    is_pinned: true,
    replies: [
      {
        id: 'r1',
        content: 'I recommend starting with the fundamentals: CAP theorem, load balancing strategies, and database sharding. Then move to design patterns like event-driven architecture.',
        author: { id: 'u2', name: 'Mike Johnson', avatar: null },
        created_at: '2024-01-15T15:00:00Z',
        upvotes: 15,
        is_private: false,
      },
      {
        id: 'r2',
        content: 'Check out "Designing Data-Intensive Applications" by Martin Kleppmann. It\'s the best resource I\'ve found.',
        author: { id: 'u3', name: 'Emma Wilson', avatar: null },
        created_at: '2024-01-15T16:30:00Z',
        upvotes: 8,
        is_private: false,
      },
      {
        id: 'r3',
        content: 'Thanks for the tip! I\'ll start with that book.',
        author: { id: 'current', name: 'You', avatar: null },
        created_at: '2024-01-15T17:00:00Z',
        upvotes: 2,
        is_private: false,
        reply_to: 'r2',
      },
    ],
  },
  {
    id: '2',
    title: 'Best practices for React useEffect dependency array',
    content: 'Can someone explain the best practices for handling the useEffect dependency array? I keep getting ESLint warnings but I\'m not sure how to properly address them.',
    author: { id: 'u4', name: 'Alex Kim', avatar: null },
    created_at: '2024-01-14T09:15:00Z',
    upvotes: 28,
    reply_count: 2,
    tags: ['react', 'hooks', 'javascript'],
    is_pinned: false,
    replies: [
      {
        id: 'r4',
        content: 'The key is to include ALL values that are used inside the effect and may change. If you need to suppress the warning, make sure you truly understand why - usually there\'s a better approach.',
        author: { id: 'u5', name: 'Chris Lee', avatar: null },
        created_at: '2024-01-14T10:00:00Z',
        upvotes: 12,
        is_private: false,
      },
    ],
  },
  {
    id: '3',
    title: 'Python async/await vs multiprocessing - when to use which?',
    content: 'I\'m confused about when to use async/await versus multiprocessing in Python. Can someone explain the trade-offs and best use cases for each?',
    author: { id: 'u6', name: 'Jordan Lee', avatar: null },
    created_at: '2024-01-13T16:45:00Z',
    upvotes: 35,
    reply_count: 0,
    tags: ['python', 'concurrency'],
    is_pinned: false,
    replies: [],
  },
];

const CURRENT_USER = { id: 'current', name: 'You' };
const PRIMARY = 'rgb(0, 62, 168)';

const normalizeAuthor = (item) => ({
  id: item?.author?.id || item?.author_id || 'anonymous',
  name: item?.author?.name || item?.author_name || 'Anonymous',
  avatar: item?.author?.avatar || null,
});

const normalizeReply = (reply = {}) => ({
  ...reply,
  id: reply.reply_id || reply.id,
  reply_id: reply.reply_id || reply.id,
  author: normalizeAuthor(reply),
  upvotes: reply.upvotes ?? reply.upvote_count ?? 0,
  downvotes: reply.downvotes ?? reply.downvote_count ?? 0,
  reply_to: reply.reply_to || reply.parent_reply_id || null,
  is_private: !!reply.is_private,
});

const normalizeThread = (thread = {}) => ({
  ...thread,
  id: thread.thread_id || thread.id,
  thread_id: thread.thread_id || thread.id,
  author: normalizeAuthor(thread),
  upvotes: thread.upvotes ?? thread.upvote_count ?? 0,
  downvotes: thread.downvotes ?? thread.downvote_count ?? 0,
  reply_count: thread.reply_count ?? thread.replies?.length ?? 0,
  replies: (thread.replies || []).map(normalizeReply),
});

export default function ForumPage() {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('hot');
  const [showNewThread, setShowNewThread] = useState(false);
  const [showThreadDetail, setShowThreadDetail] = useState(false);
  const [selectedThread, setSelectedThread] = useState(null);
  const [newThreadForm, setNewThreadForm] = useState({ title: '', content: '', tags: '' });
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [privateReplyTo, setPrivateReplyTo] = useState(null);
  const [sendingReply, setSendingReply] = useState(false);
  const [toast, setToast] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (showThreadDetail && messagesEndRef.current) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [selectedThread?.replies?.length, showThreadDetail]);

  const loadThreads = async () => {
    setLoading(true);
    try {
      const data = await getForumThreads();
      setThreads((Array.isArray(data) ? data : (data?.threads || MOCK_THREADS)).map(normalizeThread));
    } catch {
      setThreads(MOCK_THREADS.map(normalizeThread));
    }
    setLoading(false);
  };

  const handleUpvote = async (threadId, replyId = null) => {
    try {
      const targetId = replyId || threadId;
      const result = await voteForumItem(targetId, replyId ? 'reply' : 'thread', 'up');
      if (replyId) {
        const updateReplies = (replies) => replies.map(r =>
          r.id === replyId ? { ...r, upvotes: result?.upvote_count ?? r.upvotes + 1 } : r
        );
        setThreads(threads.map(t =>
          t.id === threadId ? { ...t, replies: updateReplies(t.replies || []) } : t
        ));
        if (selectedThread?.id === threadId) {
          setSelectedThread(prev => ({ ...prev, replies: updateReplies(prev.replies || []) }));
        }
      } else {
        setThreads(threads.map(t =>
          t.id === threadId ? { ...t, upvotes: result?.upvote_count ?? t.upvotes + 1 } : t
        ));
        if (selectedThread?.id === threadId) {
          setSelectedThread(prev => ({ ...prev, upvotes: result?.upvote_count ?? prev.upvotes + 1 }));
        }
      }
    } catch {
      // continue with local update
    }
  };

  const handleCreateThread = async () => {
    if (!newThreadForm.title.trim() || !newThreadForm.content.trim()) return;
    const tags = newThreadForm.tags.split(',').map(t => t.trim()).filter(Boolean);
    const threadData = { title: newThreadForm.title, content: newThreadForm.content, tags };

    try {
      const newThread = await createForumThread(threadData);
      const created = normalizeThread({
        ...threadData,
        ...newThread,
        id: newThread.thread_id || newThread.id,
        thread_id: newThread.thread_id || newThread.id,
        author: CURRENT_USER,
        created_at: new Date().toISOString(),
        upvotes: 0,
        reply_count: 0,
        is_pinned: false,
        replies: [],
      });
      setThreads([created, ...threads]);
      setShowNewThread(false);
      setNewThreadForm({ title: '', content: '', tags: '' });
    } catch (err) {
      console.error('Failed to create thread:', err);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    const content = replyText.trim();
    const parentReplyId = replyingTo?.reply_id || privateReplyTo?.reply_id || replyingTo?.id || privateReplyTo?.id || null;
    setSendingReply(true);
    try {
      const saved = await createForumReply(selectedThread.id, {
        content,
        parent_reply_id: parentReplyId,
      });
      const newReply = normalizeReply({
        ...saved,
        id: saved?.reply_id || saved?.id,
        reply_id: saved?.reply_id || saved?.id,
        content,
        author: CURRENT_USER,
        created_at: new Date().toISOString(),
        upvotes: 0,
        is_private: !!privateReplyTo,
        parent_reply_id: parentReplyId,
      });

      const updatedThread = {
        ...selectedThread,
        replies: [...(selectedThread.replies || []), newReply],
        reply_count: (selectedThread.reply_count || 0) + 1,
      };

      setThreads(threads.map(t => t.id === selectedThread.id ? updatedThread : t));
      setSelectedThread(updatedThread);
      setReplyText('');
      setReplyingTo(null);
      setPrivateReplyTo(null);
    } catch (err) {
      console.error('Failed to send reply:', err);
      setToast('Could not save message. Please try again.');
    } finally {
      setSendingReply(false);
    }
  };

  const openThreadDetail = async (thread) => {
    setSelectedThread(thread);
    setShowThreadDetail(true);
    try {
      const data = await getForumThread(thread.id);
      const detailed = normalizeThread({
        ...(data?.thread || thread),
        replies: data?.replies || [],
      });
      setSelectedThread(detailed);
      setThreads(current => current.map(t => t.id === detailed.id ? { ...t, ...detailed } : t));
    } catch (err) {
      console.error('Failed to load thread detail:', err);
    }
  };

  const closeThreadDetail = () => {
    setShowThreadDetail(false);
    setSelectedThread(null);
    setReplyText('');
    setReplyingTo(null);
    setPrivateReplyTo(null);
  };

  const filteredThreads = threads.filter(thread => {
    if (!searchQuery) return true;
    return thread.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
           thread.content?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const sortedThreads = [...filteredThreads].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    if (activeFilter === 'newest') return new Date(b.created_at) - new Date(a.created_at);
    return b.upvotes - a.upvotes;
  });

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatFullDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const getReplyToName = (replyToId) => {
    const reply = selectedThread?.replies?.find(r => r.id === replyToId);
    return reply?.author?.name || 'Unknown';
  };

  const isOwnMessage = (reply) => reply.author?.id === CURRENT_USER.id || reply.author?.name === CURRENT_USER.name;

  const handleShareThread = async (thread, event) => {
    event?.stopPropagation();
    const url = `${window.location.origin}/forum?thread=${encodeURIComponent(thread.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: thread.title, text: thread.content, url });
      } else {
        await navigator.clipboard.writeText(url);
        setToast('Discussion link copied.');
      }
    } catch {
      // User cancelled native share.
    }
  };

  const handleShareReply = async (reply) => {
    const text = reply.content || '';
    try {
      if (navigator.share) {
        await navigator.share({ title: selectedThread?.title || 'Forum message', text });
      } else {
        await navigator.clipboard.writeText(text);
        setToast('Message copied.');
      }
    } catch {
      // User cancelled native share.
    }
  };

  return (
    <div style={{ background: '#fff', minHeight: '100vh', padding: '48px 24px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 120,
            padding: '10px 14px',
            borderRadius: '8px',
            background: '#111827',
            color: '#fff',
            fontSize: '13px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
          }}>
            {toast}
            <button
              onClick={() => setToast('')}
              style={{ marginLeft: '10px', color: '#fff', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              ×
            </button>
          </div>
        )}

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '600', color: '#1a1a1a', marginBottom: '4px' }}>
              Forum
            </h1>
            <p style={{ fontSize: '14px', color: '#666' }}>
              {threads.length} discussions
            </p>
          </div>
          <button
            onClick={() => setShowNewThread(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            New Thread
          </button>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search discussions..."
              style={{
                width: '100%',
                padding: '12px 12px 12px 40px',
                border: '1px solid #e0e0e0',
                borderRadius: '6px',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => e.target.style.borderColor = PRIMARY}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {[
            { id: 'hot', label: 'Hot' },
            { id: 'newest', label: 'New' },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveFilter(id)}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                border: 'none',
                transition: 'all 0.2s',
                ...(activeFilter === id
                  ? { background: PRIMARY, color: '#fff' }
                  : { background: '#f5f5f5', color: '#666' })
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Threads List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: '140px', background: '#f5f5f5', borderRadius: '8px' }} />
            ))}
          </div>
        ) : sortedThreads.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {sortedThreads.map(thread => (
              <div
                key={thread.id}
                style={{
                  border: '1px solid #e8e8e8',
                  borderRadius: '8px',
                  padding: '20px',
                  background: '#fff',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s',
                }}
                onClick={() => openThreadDetail(thread)}
                onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{ display: 'flex', gap: '16px' }}>
                  {/* Upvote */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleUpvote(thread.id); }}
                      style={{
                        padding: '8px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#999',
                        borderRadius: '6px',
                      }}
                      onMouseEnter={(e) => e.target.style.background = '#f0f0f0'}
                      onMouseLeave={(e) => e.target.style.background = 'none'}
                    >
                      <ThumbsUp size={18} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>{thread.upvotes}</span>
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                      {thread.is_pinned && (
                        <span style={{
                          padding: '2px 8px',
                          background: PRIMARY,
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: '500',
                          borderRadius: '4px',
                        }}>
                          Pinned
                        </span>
                      )}
                      {thread.tags?.map(tag => (
                        <span key={tag} style={{
                          padding: '2px 8px',
                          background: '#f0f4f8',
                          color: '#666',
                          fontSize: '12px',
                          borderRadius: '4px',
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a1a', marginBottom: '8px' }}>
                      {thread.title}
                    </h3>
                    <p style={{ fontSize: '14px', color: '#555', marginBottom: '12px', lineHeight: '1.5' }}>
                      {thread.content.length > 180 ? thread.content.slice(0, 180) + '...' : thread.content}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: '#888' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{
                          width: '24px', height: '24px', borderRadius: '50%',
                          background: '#e8eef5', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: PRIMARY, fontSize: '12px', fontWeight: '600'
                        }}>
                          {thread.author?.name?.[0] || '?'}
                        </div>
                        {thread.author?.name || 'Anonymous'}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} />
                        {formatDate(thread.created_at)}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MessageCircle size={12} />
                        {thread.reply_count} {thread.reply_count === 1 ? 'reply' : 'replies'}
                      </span>
                      <button
                        onClick={(e) => handleShareThread(thread, e)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          border: 'none',
                          background: 'transparent',
                          color: '#888',
                          fontSize: '13px',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        <Share2 size={12} />
                        Share
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '64px 24px' }}>
            <p style={{ fontSize: '15px', color: '#666', marginBottom: '16px' }}>
              {searchQuery ? 'No discussions match your search.' : 'No discussions yet. Start one!'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowNewThread(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} />
                Start Discussion
              </button>
            )}
          </div>
        )}
      </div>

      {/* New Thread Modal */}
      {showNewThread && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            zIndex: 100,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowNewThread(false)}
        >
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '560px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #eee',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1a1a1a', margin: 0 }}>
                New Discussion
              </h2>
              <button
                onClick={() => setShowNewThread(false)}
                style={{ padding: '4px', background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '6px' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={newThreadForm.title}
                  onChange={(e) => setNewThreadForm({ ...newThreadForm, title: e.target.value })}
                  placeholder="What's your question or topic?"
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '6px' }}>
                  Content
                </label>
                <textarea
                  value={newThreadForm.content}
                  onChange={(e) => setNewThreadForm({ ...newThreadForm, content: e.target.value })}
                  placeholder="Provide more details..."
                  rows={5}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none',
                    resize: 'vertical',
                    minHeight: '100px',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                    lineHeight: '1.5',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', color: '#333', marginBottom: '6px' }}>
                  Tags <span style={{ fontWeight: '400', color: '#999' }}>(comma separated)</span>
                </label>
                <input
                  type="text"
                  value={newThreadForm.tags}
                  onChange={(e) => setNewThreadForm({ ...newThreadForm, tags: e.target.value })}
                  placeholder="system-design, react, python"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                />
              </div>
            </div>
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #eee',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
            }}>
              <button
                onClick={() => setShowNewThread(false)}
                style={{
                  padding: '10px 18px',
                  background: '#fff',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  fontSize: '14px',
                  color: '#333',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateThread}
                disabled={!newThreadForm.title.trim() || !newThreadForm.content.trim()}
                style={{
                  padding: '10px 18px',
                  background: (!newThreadForm.title.trim() || !newThreadForm.content.trim()) ? '#ccc' : PRIMARY,
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#fff',
                  cursor: (!newThreadForm.title.trim() || !newThreadForm.content.trim()) ? 'not-allowed' : 'pointer',
                }}
              >
                Post
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thread Detail Modal */}
      {showThreadDetail && selectedThread && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            zIndex: 100,
          }}
          onClick={(e) => e.target === e.currentTarget && closeThreadDetail()}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid #eee',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <button
                onClick={closeThreadDetail}
                style={{
                  padding: '6px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#666',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <ChevronLeft size={20} />
              </button>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#1a1a1a', margin: 0 }}>
                  {selectedThread.title}
                </h2>
              </div>
              <button
                onClick={closeThreadDetail}
                style={{
                  padding: '4px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#999',
                }}
              >
                <X size={20} />
              </button>
              <button
                onClick={(e) => handleShareThread(selectedThread, e)}
                style={{
                  padding: '7px 10px',
                  background: '#f3f4f6',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  color: '#374151',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                }}
              >
                <Share2 size={13} />
                Share
              </button>
            </div>

            {/* Original Post Summary */}
            <div style={{
              padding: '16px 20px',
              background: '#f8f9fa',
              borderBottom: '1px solid #eee',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%',
                  background: PRIMARY, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: '13px', fontWeight: '600'
                }}>
                  {selectedThread.author?.name?.[0] || '?'}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#1a1a1a' }}>
                    {selectedThread.author?.name || 'Anonymous'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#888' }}>
                    {formatDate(selectedThread.created_at)}
                  </div>
                </div>
                <button
                  onClick={() => handleUpvote(selectedThread.id)}
                  style={{
                    marginLeft: 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 10px',
                    background: 'none',
                    border: '1px solid #e0e0e0',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#666',
                    cursor: 'pointer',
                  }}
                >
                  <ThumbsUp size={12} />
                  {selectedThread.upvotes}
                </button>
              </div>
              <p style={{ fontSize: '13px', color: '#444', lineHeight: '1.5', margin: 0 }}>
                {selectedThread.content.length > 200 ? selectedThread.content.slice(0, 200) + '...' : selectedThread.content}
              </p>
            </div>

            {/* Messages Container */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {selectedThread.replies?.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px', color: '#999', fontSize: '14px' }}>
                  No replies yet. Be the first to reply!
                </div>
              )}
              {selectedThread.replies?.map(reply => (
                <div
                  key={reply.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isOwnMessage(reply) ? 'flex-end' : 'flex-start',
                  }}
                >
                  {reply.reply_to && !reply.is_private && (
                    <div style={{
                      fontSize: '11px',
                      color: '#888',
                      marginBottom: '4px',
                      marginLeft: isOwnMessage(reply) ? 0 : '40px',
                      marginRight: isOwnMessage(reply) ? '40px' : 0,
                    }}>
                      ↳ replying to {getReplyToName(reply.reply_to)}
                    </div>
                  )}
                  <div style={{
                    display: 'flex',
                    flexDirection: isOwnMessage(reply) ? 'row-reverse' : 'row',
                    alignItems: 'flex-start',
                    gap: '8px',
                    maxWidth: '85%',
                  }}>
                    <div style={{
                      width: '28px', height: '28px', borderRadius: '50%',
                      background: isOwnMessage(reply) ? PRIMARY : '#e8eef5',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: isOwnMessage(reply) ? '#fff' : PRIMARY,
                      fontSize: '11px', fontWeight: '600',
                      flexShrink: 0,
                    }}>
                      {reply.author?.name?.[0] || '?'}
                    </div>
                    <div>
                      <div style={{
                        display: 'flex',
                        flexDirection: isOwnMessage(reply) ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '4px',
                      }}>
                        <span style={{ fontSize: '12px', fontWeight: '500', color: '#333' }}>
                          {isOwnMessage(reply) ? 'You' : (reply.author?.name || 'Anonymous')}
                        </span>
                        {reply.is_private && (
                          <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                            padding: '1px 5px',
                            background: '#fff8e6',
                            color: '#f57c00',
                            fontSize: '9px',
                            fontWeight: '500',
                            borderRadius: '3px',
                          }}>
                            <Lock size={8} />
                            Private
                          </span>
                        )}
                        <span style={{ fontSize: '10px', color: '#aaa' }}>
                          {formatDate(reply.created_at)}
                        </span>
                      </div>
                      <div style={{
                        padding: '10px 14px',
                        background: reply.is_private
                          ? '#fff8e6'
                          : (isOwnMessage(reply) ? PRIMARY : '#f5f5f5'),
                        color: reply.is_private
                          ? '#333'
                          : (isOwnMessage(reply) ? '#fff' : '#333'),
                        borderRadius: isOwnMessage(reply) ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                        fontSize: '13px',
                        lineHeight: '1.4',
                        border: reply.is_private ? '1px solid #ffe082' : 'none',
                      }}>
                        {reply.content}
                      </div>
                      <div style={{
                        display: 'flex',
                        gap: '12px',
                        marginTop: '4px',
                        justifyContent: isOwnMessage(reply) ? 'flex-end' : 'flex-start',
                      }}>
                        <button
                          onClick={() => handleUpvote(selectedThread.id, reply.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                            padding: '2px 6px',
                            background: 'none',
                            border: 'none',
                            fontSize: '11px',
                            color: '#999',
                            cursor: 'pointer',
                          }}
                        >
                          <ThumbsUp size={10} />
                          {reply.upvotes}
                        </button>
                        <button
                          onClick={() => handleShareReply(reply)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                            padding: '2px 6px',
                            background: 'none',
                            border: 'none',
                            fontSize: '11px',
                            color: '#999',
                            cursor: 'pointer',
                          }}
                        >
                          <Share2 size={10} />
                          Share
                        </button>
                        {!isOwnMessage(reply) && (
                          <>
                            <button
                              onClick={() => { setReplyingTo(reply); setPrivateReplyTo(null); }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '2px 6px',
                                background: 'none',
                                border: 'none',
                                fontSize: '11px',
                                color: '#999',
                                cursor: 'pointer',
                              }}
                            >
                              <Reply size={10} />
                              Reply
                            </button>
                            <button
                              onClick={() => { setPrivateReplyTo(reply); setReplyingTo(null); }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '2px 6px',
                                background: 'none',
                                border: 'none',
                                fontSize: '11px',
                                color: '#999',
                                cursor: 'pointer',
                              }}
                            >
                              <Lock size={10} />
                              Private
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply Input */}
            <div style={{
              padding: '12px 20px',
              borderTop: '1px solid #eee',
              background: '#fff',
            }}>
              {(replyingTo || privateReplyTo) && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  background: privateReplyTo ? '#fff8e6' : '#f0f4f8',
                  borderRadius: '8px',
                  marginBottom: '10px',
                  fontSize: '12px',
                }}>
                  {privateReplyTo ? (
                    <>
                      <Lock size={12} style={{ color: '#f57c00' }} />
                      <span style={{ color: '#333' }}>Private reply to <strong>{privateReplyTo.author?.name}</strong></span>
                    </>
                  ) : (
                    <>
                      <Reply size={12} style={{ color: PRIMARY }} />
                      <span style={{ color: '#333' }}>Replying to <strong>{replyingTo.author?.name}</strong></span>
                    </>
                  )}
                  <button
                    onClick={() => { setReplyingTo(null); setPrivateReplyTo(null); }}
                    style={{
                      marginLeft: 'auto',
                      padding: '2px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#999',
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={privateReplyTo ? "Write a private message..." : "Write a reply..."}
                  rows={2}
                  disabled={sendingReply}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    fontSize: '13px',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'inherit',
                    lineHeight: '1.4',
                  }}
                  onFocus={(e) => e.target.style.borderColor = PRIMARY}
                  onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                />
                <button
                  onClick={handleSendReply}
                  disabled={!replyText.trim() || sendingReply}
                  style={{
                    padding: '10px 14px',
                    background: (replyText.trim() && !sendingReply) ? PRIMARY : '#ccc',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#fff',
                    cursor: (replyText.trim() && !sendingReply) ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Send size={14} />
                  {sendingReply ? 'Sending' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
