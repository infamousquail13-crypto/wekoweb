// src/pages/ClassLayout/ClassFeedTab.jsx
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { MessageSquare, Send, Trash2, MoreVertical, Heart, ThumbsUp, Smile, Edit, Paperclip, X, Image as ImageIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function ClassFeedTab({ classId, cls }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);
  const [reactionPicker, setReactionPicker] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [commentText, setCommentText] = useState({});
  const [showComments, setShowComments] = useState({});
  const [attachments, setAttachments] = useState([]);
  const [editAttachments, setEditAttachments] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  
  const token = localStorage.getItem("token");
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isTeacher = currentUser?.role === "teacher";
  const fileInputRef = useRef(null);
  const editFileInputRef = useRef(null);

  const reactions = ['👍', '❤️', '😄', '🎉', '👏', '🔥'];

  useEffect(() => {
    fetchPosts();
  }, [classId]);

  const fetchPosts = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/posts/${classId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(res.data);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setAttachments(files);
    
    // Create preview URLs
    const urls = files.map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
  };

  const removeAttachment = (index) => {
    const newAttachments = attachments.filter((_, i) => i !== index);
    const newPreviews = previewUrls.filter((_, i) => i !== index);
    setAttachments(newAttachments);
    setPreviewUrls(newPreviews);
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!newPost.trim() && attachments.length === 0) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", newPost);
      
      attachments.forEach((file) => {
        formData.append("attachments", file);
      });

      await axios.post(
        `http://localhost:5000/api/posts/${classId}`,
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          } 
        }
      );
      
      setNewPost("");
      setAttachments([]);
      setPreviewUrls([]);
      fetchPosts();
    } catch (err) {
      console.error("Error creating post:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditPost = async (postId) => {
    try {
      const formData = new FormData();
      formData.append("content", editContent);
      
      editAttachments.forEach((file) => {
        formData.append("attachments", file);
      });

      await axios.put(
        `http://localhost:5000/api/posts/${postId}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          },
        }
      );
      
      setEditingPost(null);
      setEditContent("");
      setEditAttachments([]);
      fetchPosts();
    } catch (err) {
      console.error("Error updating post:", err);
    }
  };

  const handleDelete = async (postId) => {
    if (!confirm("Delete this post?")) return;

    try {
      await axios.delete(`http://localhost:5000/api/posts/${postId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchPosts();
    } catch (err) {
      console.error("Error deleting post:", err);
    }
  };

  const handleReaction = async (postId, emoji) => {
    try {
      await axios.post(
        `http://localhost:5000/api/posts/${postId}/reaction`,
        { emoji },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReactionPicker(null);
      fetchPosts();
    } catch (err) {
      console.error("Error adding reaction:", err);
    }
  };

  const handleAddComment = async (postId) => {
    const text = commentText[postId]?.trim();
    if (!text) return;

    try {
      await axios.post(
        `http://localhost:5000/api/posts/${postId}/comment`,
        { text },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setCommentText({ ...commentText, [postId]: "" });
      fetchPosts();
    } catch (err) {
      console.error("Error adding comment:", err);
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (!confirm("Delete this comment?")) return;

    try {
      await axios.delete(
        `http://localhost:5000/api/posts/${postId}/comment/${commentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchPosts();
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  const getReactionCounts = (reactions = []) => {
    const counts = {};
    reactions.forEach(r => {
      counts[r.emoji] = (counts[r.emoji] || 0) + 1;
    });
    return counts;
  };

  const hasUserReacted = (reactions = [], emoji) => {
    return reactions.some(r => r.user === currentUser._id && r.emoji === emoji);
  };

  const isArchived = cls?.archived || false; // ✅ Check if class is archived

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Archived Warning Banner */}
      {isArchived && (
        <div className="mb-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-bold text-yellow-800">
                📦 This class is archived - Read only mode
              </p>
              <p className="text-xs text-yellow-700 mt-1">
                You can view all content but cannot post, comment, or interact.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Post creation - Hide if archived */}
      {!isArchived && isTeacher && (
        <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
          <div className="flex items-start gap-4">
            <img
              src={currentUser.profileImage ? `http://localhost:5000${currentUser.profileImage}` : "/default-avatar.png"}
              alt="You"
              className="w-12 h-12 rounded-full object-cover ring-2 ring-indigo-100"
            />
            <form onSubmit={handlePostSubmit} className="flex-1">
              <textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="Share something with your class..."
                className="w-full border-2 border-gray-200 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none transition-all"
                rows="3"
              />

              {/* File Preview */}
              {previewUrls.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {previewUrls.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img src={url} alt="Preview" className="w-full h-24 object-cover rounded-lg" />
                      <button
                        type="button"
                        onClick={() => removeAttachment(idx)}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center mt-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                >
                  <Paperclip size={18} />
                  Attach Files
                </button>
                
                <button
                  type="submit"
                  disabled={loading || (!newPost.trim() && attachments.length === 0)}
                  className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-2.5 rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg font-medium"
                >
                  <Send size={18} />
                  {loading ? "Posting..." : "Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-12 text-center border-2 border-dashed border-gray-300">
            <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium text-lg">No posts yet</p>
            <p className="text-gray-500 text-sm mt-2">
              {isTeacher ? "Be the first to share something!" : "Your teacher hasn't posted anything yet"}
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const isOwner = post.author?._id === currentUser._id;
            const canDelete = isOwner || isTeacher;
            const reactionCounts = getReactionCounts(post.reactions);

            return (
              <div
                key={post._id}
                className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all border border-gray-100 overflow-hidden"
              >
                {/* Post Header */}
                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={post.author?.profileImage ? `http://localhost:5000${post.author.profileImage}` : "/default-avatar.png"}
                        alt={post.author?.fullName}
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-200"
                      />
                      <div>
                        <p className="font-bold text-gray-900">{post.author?.fullName || "Unknown"}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(post.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    {canDelete && !cls?.archived && (
                      <div className="relative">
                        <button
                          onClick={() => setMenuOpen(menuOpen === post._id ? null : post._id)}
                          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        >
                          <MoreVertical size={20} className="text-gray-600" />
                        </button>

                        {menuOpen === post._id && (
                          <div className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl p-2 w-40 z-10">
                            {isOwner && (
                              <button
                                onClick={() => {
                                  setEditingPost(post._id);
                                  setEditContent(post.content);
                                  setMenuOpen(null);
                                }}
                                className="flex items-center gap-2 text-gray-700 hover:bg-gray-100 w-full text-left px-3 py-2 rounded-lg transition-colors"
                              >
                                <Edit size={16} />
                                Edit
                              </button>
                            )}
                            <button
                              onClick={() => {
                                handleDelete(post._id);
                                setMenuOpen(null);
                              }}
                              className="flex items-center gap-2 text-red-600 hover:bg-red-50 w-full text-left px-3 py-2 rounded-lg transition-colors"
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Edit Mode */}
                {editingPost === post._id ? (
                  <div className="px-6 pb-4">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full border-2 border-indigo-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      rows="3"
                    />
                    <div className="flex justify-end gap-2 mt-3">
                      <button
                        onClick={() => {
                          setEditingPost(null);
                          setEditContent("");
                        }}
                        className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleEditPost(post._id)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Post Content */}
                    <div className="px-6 pb-4">
                      <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                        {post.content}
                      </p>

                      {/* Attachments */}
                      {post.attachments && post.attachments.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          {post.attachments.map((file, idx) => {
                            const isImage = file.mimetype?.startsWith('image/');
                            return isImage ? (
                              <img
                                key={idx}
                                src={`http://localhost:5000${file.path}`}
                                alt="Attachment"
                                className="w-full h-48 object-cover rounded-lg cursor-pointer hover:opacity-90 transition"
                                onClick={() => window.open(`http://localhost:5000${file.path}`, '_blank')}
                              />
                            ) : (
                              <a
                                key={idx}
                                href={`http://localhost:5000${file.path}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 p-3 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                              >
                                <Paperclip size={18} className="text-gray-600" />
                                <span className="text-sm text-gray-700 truncate">{file.filename}</span>
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Reactions Bar */}
                    <div className="px-6 py-3 border-t border-gray-100 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-wrap">
                          {Object.entries(reactionCounts).map(([emoji, count]) => (
                            <button
                              key={emoji}
                              onClick={() => handleReaction(post._id, emoji)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-all ${
                                hasUserReacted(post.reactions, emoji)
                                  ? 'bg-indigo-100 border-2 border-indigo-300'
                                  : 'bg-white border-2 border-gray-200 hover:border-indigo-200'
                              }`}
                            >
                              <span className="text-lg">{emoji}</span>
                              <span className="text-sm font-medium text-gray-700">{count}</span>
                            </button>
                          ))}
                        </div>

                        {!cls?.archived && (
                          <div className="relative">
                            <button
                              onClick={() => setReactionPicker(reactionPicker === post._id ? null : post._id)}
                              className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-gray-200 rounded-full hover:border-indigo-300 transition-all"
                            >
                              <Smile size={18} className="text-gray-600" />
                              <span className="text-sm font-medium text-gray-700">React</span>
                            </button>

                            {reactionPicker === post._id && (
                              <div className="absolute right-0 bottom-full mb-2 bg-white border-2 border-gray-200 rounded-2xl shadow-xl p-3 flex gap-2 z-10">
                                {reactions.map((emoji) => (
                                  <button
                                    key={emoji}
                                    onClick={() => handleReaction(post._id, emoji)}
                                    className="text-2xl hover:scale-125 transition-transform p-2 hover:bg-gray-100 rounded-lg"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Comments Section */}
                    <div className="px-6 py-4 border-t border-gray-100">
                      <button
                        onClick={() => setShowComments({ ...showComments, [post._id]: !showComments[post._id] })}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-700 mb-3"
                      >
                        {post.comments?.length || 0} Comments {showComments[post._id] ? '▼' : '▶'}
                      </button>

                      {showComments[post._id] && (
                        <div className="space-y-3 mb-4">
                          {post.comments?.map((comment) => (
                            <div key={comment._id} className="flex gap-3 bg-gray-50 p-3 rounded-lg">
                              <img
                                src={comment.user?.profileImage ? `http://localhost:5000${comment.user.profileImage}` : "/default-avatar.png"}
                                alt={comment.user?.fullName}
                                className="w-8 h-8 rounded-full object-cover"
                              />
                              <div className="flex-1">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-semibold text-sm">{comment.user?.fullName}</p>
                                    <p className="text-gray-700 text-sm mt-1">{comment.text}</p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      {new Date(comment.createdAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </p>
                                  </div>
                                  {(isTeacher || comment.user?._id === currentUser._id) && !cls?.archived && (
                                    <button
                                      onClick={() => handleDeleteComment(post._id, comment._id)}
                                      className="text-red-500 hover:text-red-700 p-1"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add Comment */}
                      {!cls?.archived && (
                        <div className="flex gap-3">
                          <img
                            src={currentUser.profileImage ? `http://localhost:5000${currentUser.profileImage}` : "/default-avatar.png"}
                            alt="You"
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={commentText[post._id] || ""}
                              onChange={(e) => setCommentText({ ...commentText, [post._id]: e.target.value })}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  handleAddComment(post._id);
                                }
                              }}
                              placeholder="Write a comment..."
                              className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <button
                              onClick={() => handleAddComment(post._id)}
                              disabled={!commentText[post._id]?.trim()}
                              className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition disabled:bg-gray-300"
                            >
                              <Send size={18} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Archived Notice */}
      {cls?.archived && posts.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-yellow-400 rounded-xl p-4 text-center">
          <p className="text-yellow-800 font-medium">
            📦 This class is archived - You can view posts but cannot create new ones, react, or comment
          </p>
        </div>
      )}
    </div>
  );
}