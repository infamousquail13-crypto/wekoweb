// src/components/Stream.jsx
import { useEffect, useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { getPosts, createPost, deletePost } from "../api/post";
import axios from "axios";
import { MoreVertical } from "lucide-react";

export default function Stream({ classId }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [newPost, setNewPost] = useState({
    type: "announcement",
    title: "",
    content: "",
    attachments: [],
  });

  const [commentText, setCommentText] = useState({});
  const [menuOpen, setMenuOpen] = useState(null);
  const [commentMenuOpen, setCommentMenuOpen] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [editingComment, setEditingComment] = useState(null);
  const [editContent, setEditContent] = useState("");

  const postMenuRef = useRef(null);
  const commentMenuRef = useRef(null);

  const getImageUrl = (path) => {
    if (!path) return "/default-avatar.png";
    if (path.startsWith("http")) return path;
    return `http://localhost:5000${path}`;
  };

  useEffect(() => {
    fetchPosts();
  }, [classId]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        postMenuRef.current &&
        !postMenuRef.current.contains(e.target) &&
        commentMenuRef.current &&
        !commentMenuRef.current.contains(e.target)
      ) {
        setMenuOpen(null);
        setCommentMenuOpen(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await getPosts(classId);
      setPosts(res.data);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
    }
  };

  const handleFileChange = (e) => {
    setNewPost({ ...newPost, attachments: Array.from(e.target.files) });
  };

  const handleCreate = async () => {
    if (!newPost.content.trim()) return;

    const formData = new FormData();
    formData.append("type", newPost.type);
    formData.append("title", newPost.title);
    formData.append("content", newPost.content);
    newPost.attachments.forEach((file) => formData.append("attachments", file));

    try {
      await createPost(classId, formData);
      setNewPost({ type: "announcement", title: "", content: "", attachments: [] });
      setExpanded(false);
      fetchPosts();
    } catch (err) {
      console.error("Failed to create post:", err);
    }
  };

  const handleDelete = async (postId) => {
    try {
      await deletePost(postId);
      fetchPosts();
    } catch (err) {
      console.error("Failed to delete post:", err);
    }
  };

  const handleUpdatePost = async (postId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/posts/${postId}`,
        { content: editContent },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setEditingPost(null);
      setEditContent("");
      fetchPosts();
    } catch (err) {
      console.error("Failed to edit post:", err);
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      await axios.delete(
        `http://localhost:5000/api/posts/${postId}/comments/${commentId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      fetchPosts();
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const handleUpdateComment = async (postId, commentId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/posts/${postId}/comments/${commentId}`,
        { content: editContent },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setEditingComment(null);
      setEditContent("");
      fetchPosts();
    } catch (err) {
      console.error("Failed to edit comment:", err);
    }
  };

  const handleAddComment = async (postId) => {
    const text = commentText[postId];
    if (!text || !text.trim()) return;

    try {
      await axios.post(
        `http://localhost:5000/api/posts/${postId}/comments`,
        { content: text },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setCommentText({ ...commentText, [postId]: "" });
      fetchPosts();
    } catch (err) {
      console.error("Failed to add comment:", err);
    }
  };

  const getFileName = (file) => {
    if (!file) return "Unknown file";
    if (typeof file === "string") return file.split("/").pop();
    return file.originalName || "Unnamed file";
  };

  return (
    <div className="space-y-6">
      {/* Compact Post Input */}
      {!expanded ? (
        <div
          className="border rounded-lg p-4 shadow bg-white flex items-center gap-3 cursor-pointer hover:bg-gray-50"
          onClick={() => setExpanded(true)}
        >
          <img
            src={getImageUrl(user?.profileImage)}
            alt="avatar"
            className="w-10 h-10 rounded-full object-cover"
          />
          <span className="text-gray-500">Share something with your class...</span>
        </div>
      ) : (
        /* Expanded Post Form */
        <div className="border rounded-lg p-4 shadow bg-white">
          <div className="flex items-start gap-3">
            <img
              src={getImageUrl(user?.profileImage)}
              alt="avatar"
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="flex-1">
              <select
                value={newPost.type}
                onChange={(e) => setNewPost({ ...newPost, type: e.target.value })}
                className="border rounded-lg px-3 py-2 mb-3 w-full"
              >
                <option value="announcement">Announcement</option>
                <option value="material">Material</option>
              </select>

              <input
                type="text"
                placeholder="Title (optional)"
                value={newPost.title}
                onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                className="border rounded-lg px-3 py-2 mb-3 w-full"
              />

              <textarea
                placeholder="Write something..."
                value={newPost.content}
                onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                className="border rounded-lg px-3 py-2 mb-3 w-full"
              />

              <input type="file" multiple onChange={handleFileChange} className="mb-3" />

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setExpanded(false)}
                  className="px-4 py-2 rounded-lg border text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                >
                  Post
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Posts List */}
      {posts.map((post) => (
        <div key={post._id} className="border rounded-lg p-4 shadow-sm bg-white">
          <div className="flex items-start gap-3">
            <img
              src={getImageUrl(post.teacherAvatar)}
              alt="avatar"
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold">{post.teacherName}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(post.createdAt).toLocaleString()}
                  </p>
                </div>

                {user?._id === post.teacherId && (
                  <div className="relative" ref={postMenuRef}>
                    <button onClick={() => setMenuOpen(menuOpen === post._id ? null : post._id)}>
                      <MoreVertical />
                    </button>
                    {menuOpen === post._id && (
                      <div className="absolute right-0 mt-2 bg-white border rounded shadow p-2 space-y-2 w-28">
                        <button
                          onClick={() => {
                            setEditingPost(post._id);
                            setEditContent(post.content);
                            setMenuOpen(null);
                          }}
                          className="block text-gray-700 hover:bg-gray-100 w-full text-left px-2 py-2 rounded-md text-sm"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(post._id)}
                          className="block text-red-600 hover:bg-red-50 w-full text-left px-2 py-2 rounded-md text-sm"
                        >
                          🗑 Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Edit Post */}
              {editingPost === post._id ? (
                <div className="mt-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="border rounded-lg w-full p-2"
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => handleUpdatePost(post._id)}
                      className="bg-indigo-600 text-white px-3 py-1 rounded-lg"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingPost(null)}
                      className="px-3 py-1 rounded-lg border"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {post.title && <h3 className="mt-2 font-bold">{post.title}</h3>}
                  <p className="text-gray-700">{post.content}</p>
                </>
              )}

              {post.attachments?.length > 0 && (
                <div className="mt-2 space-y-1">
                  <p className="text-sm font-medium">Attachments:</p>
                  {post.attachments.map((file, i) => (
                    <a
                      key={i}
                      href={`http://localhost:5000${
                        typeof file === "string" ? file : file.path
                      }`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 text-sm underline block"
                    >
                      {getFileName(file)}
                    </a>
                  ))}
                </div>
              )}

              {/* Comments Section */}
              <div className="mt-4 border-t pt-3">
                {post.comments?.map((comment) => {
                  const isOwner = comment.user?._id === user?._id;
                  const isTeacher = user?._id === post.teacherId;

                  return (
                    <div key={comment._id} className="flex items-start gap-2 mb-3">
                      <img
                        src={getImageUrl(comment.user?.avatar)}
                        alt="avatar"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div className="bg-gray-100 px-3 py-2 rounded-lg flex-1 relative">
                        <p className="text-sm font-medium">{comment.user?.fullName}</p>

                        {editingComment === comment._id ? (
                          <div>
                            <textarea
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="border rounded-lg w-full p-1"
                            />
                            <div className="flex gap-2 mt-1">
                              <button
                                onClick={() => handleUpdateComment(post._id, comment._id)}
                                className="bg-indigo-600 text-white px-2 py-1 rounded-lg text-xs"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingComment(null)}
                                className="px-2 py-1 rounded-lg border text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm">{comment.content}</p>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleString()}
                            </span>
                          </>
                        )}

                        {(isOwner || isTeacher) && (
                          <div className="absolute top-1 right-1" ref={commentMenuRef}>
                            <button
                              onClick={() =>
                                setCommentMenuOpen(
                                  commentMenuOpen === comment._id ? null : comment._id
                                )
                              }
                            >
                              <MoreVertical size={16} />
                            </button>
                            {commentMenuOpen === comment._id && (
                              <div className="absolute right-0 mt-2 bg-white border rounded shadow p-2 space-y-2 w-28">
                                {isOwner && (
                                  <button
                                    onClick={() => {
                                      setEditingComment(comment._id);
                                      setEditContent(comment.content);
                                      setCommentMenuOpen(null);
                                    }}
                                    className="block text-gray-700 hover:bg-gray-100 w-full text-left px-2 py-2 rounded-md text-sm"
                                  >
                                    ✏️ Edit
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteComment(post._id, comment._id)}
                                  className="block text-red-600 hover:bg-red-50 w-full text-left px-2 py-2 rounded-md text-sm"
                                >
                                  🗑 Delete
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Add Comment */}
                <div className="flex items-center gap-2">
                  <img
                    src={getImageUrl(user?.profileImage)}
                    alt="avatar"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText[post._id] || ""}
                    onChange={(e) => setCommentText({ ...commentText, [post._id]: e.target.value })}
                    className="border rounded-lg px-3 py-1 flex-1"
                  />
                  <button
                    onClick={() => handleAddComment(post._id)}
                    className="bg-indigo-600 text-white px-3 py-1 rounded-lg text-sm"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
