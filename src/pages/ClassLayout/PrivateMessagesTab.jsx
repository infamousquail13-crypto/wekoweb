import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import API from "../../api/axios";
import io from "socket.io-client";
import { FiSearch, FiMic, FiPaperclip, FiSend, FiUsers, FiX, FiSmile } from "react-icons/fi";

const SOCKET_URL = "http://localhost:5000";

export default function PrivateMessagesTab({ classId, initialRecipientId, archived = false }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [members, setMembers] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(null);

  const emojis = ['❤️', '👍', '😂', '😮', '😢', '🙏', '👏', '🔥'];

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on("connect", () => {
      console.log("Socket connected");
      socketRef.current.emit("user:online", user._id);
    });

    socketRef.current.on("users:online", (users) => {
      setOnlineUsers(users);
    });

    socketRef.current.on("message:new", (message) => {
      setMessages(prev => [...prev, message]);
      scrollToBottom();
    });

    socketRef.current.on("message:reaction", ({ messageId, reactions }) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageId ? { ...msg, reactions } : msg
      ));
    });

    socketRef.current.on("user:typing", ({ userId, userName, isTyping }) => {
      if (userId !== user._id) {
        setTypingUsers(prev => ({
          ...prev,
          [userId]: isTyping ? userName : null
        }));
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [user._id]);

  useEffect(() => {
    fetchConversations();
    fetchMembers();
  }, [classId]);

  useEffect(() => {
    if (initialRecipientId) {
      handleStartChat(initialRecipientId);
    }
  }, [initialRecipientId]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages();
      socketRef.current?.emit("join:conversation", selectedConversation._id);
      
      return () => {
        socketRef.current?.emit("leave:conversation", selectedConversation._id);
      };
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const res = await API.get(`/messages/${classId}/conversations`);
      setConversations(res.data);
    } catch (err) {
      console.error("Error fetching conversations:", err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await API.get(`/messages/${classId}/members`);
      setMembers(res.data);
    } catch (err) {
      console.error("Error fetching members:", err);
    }
  };

  const fetchMessages = async () => {
    if (!selectedConversation) return;
    try {
      const res = await API.get(`/messages/conversation/${selectedConversation._id}/messages`);
      setMessages(res.data);
      await API.post(`/messages/conversation/${selectedConversation._id}/read`);
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  };

  const handleStartChat = async (recipientId) => {
    try {
      const res = await API.post(`/messages/${classId}/conversation`, { recipientId });
      setSelectedConversation(res.data);
      setShowNewChat(false);
      fetchConversations();
    } catch (err) {
      console.error("Error starting chat:", err);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length < 2) {
      alert("Please enter a group name and select at least 2 members");
      return;
    }

    try {
      console.log("📤 Creating group:", {
        groupName,
        participantIds: selectedMembers
      });

      const res = await API.post(`/messages/${classId}/group`, {
        groupName: groupName.trim(),
        participantIds: selectedMembers
      });

      console.log("✅ Group created:", res.data);

      setSelectedConversation(res.data);
      setShowCreateGroup(false);
      setGroupName("");
      setSelectedMembers([]);
      fetchConversations();
      
      alert(`Group "${groupName}" created successfully!`);
    } catch (err) {
      console.error("❌ Error creating group:", err);
      alert(err.response?.data?.message || "Failed to create group");
    }
  };

  const handleTyping = () => {
    if (!selectedConversation) return;

    socketRef.current?.emit("typing:start", {
      conversationId: selectedConversation._id,
      userId: user._id,
      userName: user.fullName
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing:stop", {
        conversationId: selectedConversation._id,
        userId: user._id
      });
    }, 2000);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      await API.post(`/messages/conversation/${selectedConversation._id}/message`, {
        content: newMessage
      });
      
      setNewMessage("");
      socketRef.current?.emit("typing:stop", {
        conversationId: selectedConversation._id,
        userId: user._id
      });
      
      fetchConversations();
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedConversation) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("messageType", file.type.startsWith("image/") ? "image" : "file");

    setUploadingFile(true);
    try {
      await API.post(`/messages/conversation/${selectedConversation._id}/file`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      fetchConversations();
    } catch (err) {
      console.error("Error uploading file:", err);
      alert("Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice-message.wav');
        formData.append('duration', recordingTime);

        try {
          await API.post(`/messages/conversation/${selectedConversation._id}/voice`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
          });
          fetchConversations();
        } catch (err) {
          console.error("Error sending voice message:", err);
        }

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error starting recording:", err);
      alert("Could not access microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getConversationName = (conv) => {
    if (conv.isGroup) return conv.groupName;
    const otherUser = conv.participants.find(p => p._id !== user._id);
    return otherUser?.fullName || "Unknown";
  };

  const getConversationImage = (conv) => {
    if (conv.isGroup) return conv.groupImage || "/default-group.png";
    const otherUser = conv.participants.find(p => p._id !== user._id);
    return otherUser?.profileImage ? `http://localhost:5000${otherUser.profileImage}` : "/default-avatar.png";
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const activeTypingUsers = Object.entries(typingUsers)
    .filter(([_, name]) => name)
    .map(([_, name]) => name);

  const getConversationEmoji = (conv) => {
    if (conv.isGroup) {
      // Group chat emojis - rotate through different ones
      const groupEmojis = ['👥', '🎓', '📚', '💼', '🌟', '🚀', '🎯', '💡'];
      const index = conv.participants.length % groupEmojis.length;
      return groupEmojis[index];
    }
    
    // 1-on-1 chat emojis based on user role or name
    const otherUser = conv.participants.find(p => p._id !== user._id);
    if (!otherUser) return '👤';
    
    // If other user is teacher, show teacher emoji
    if (otherUser.role === 'teacher') return '👨‍🏫';
    
    // For students, rotate through friendly emojis based on name
    const studentEmojis = ['😊', '🙂', '😎', '🤓', '😄', '🌸', '🦄', '🐱'];
    const nameLength = otherUser.fullName?.length || 0;
    const index = nameLength % studentEmojis.length;
    return studentEmojis[index];
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await API.post(`/messages/message/${messageId}/reaction`, { emoji });
      setShowEmojiPicker(null);
    } catch (err) {
      console.error("Error adding reaction:", err);
    }
  };

  return (
    <div className="h-[600px] flex bg-white rounded-lg shadow-lg overflow-hidden">
      {archived && (
        <div className="absolute top-0 left-0 right-0 p-4 bg-yellow-50 border-b-4 border-yellow-400 z-10">
          <p className="text-yellow-800 font-medium text-center">
            ⚠️ This class is archived. Messaging is disabled.
          </p>
        </div>
      )}

      {/* LEFT SIDEBAR - Conversations List */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-xl font-bold flex-1">Chats</h2>
            {!archived && (
              <>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
                  title="New 1-on-1 Chat"
                >
                  + New
                </button>
                <button
                  onClick={() => setShowCreateGroup(true)}
                  className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  title="Create Group Chat"
                >
                  <FiUsers size={18} />
                </button>
              </>
            )}
          </div>
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 p-4">
              <FiSearch size={48} className="mb-4 text-gray-300" />
              <p className="text-center">No conversations yet</p>
              <p className="text-sm text-center mt-2">Click "New" to start chatting</p>
            </div>
          ) : (
            conversations
              .filter(conv => 
                getConversationName(conv).toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((conv) => {
                const otherUser = conv.participants.find(p => p._id !== user._id);
                const isOnline = otherUser && isUserOnline(otherUser._id);
                const emoji = getConversationEmoji(conv);
                
                return (
                  <div
                    key={conv._id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 border-b border-gray-100 transition ${
                      selectedConversation?._id === conv._id ? 'bg-indigo-50' : ''
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <img
                        src={getConversationImage(conv)}
                        alt={getConversationName(conv)}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      {/* ✅ Keep only online indicator dot, no emoji badge */}
                      {isOnline && !conv.isGroup && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                      )}
                      {conv.isGroup && (
                        <span className="absolute top-0 right-0 w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold border-2 border-white">
                          {conv.participants.length}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <p className="font-semibold text-gray-900 truncate">
                          {getConversationName(conv)}
                        </p>
                        {conv.lastMessage && (
                          <span className="text-xs text-gray-500 ml-2">
                            {new Date(conv.lastMessage.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        )}
                      </div>
                      {conv.lastMessage && (
                        <p className="text-sm text-gray-600 truncate">
                          {conv.lastMessage.content || '📎 Attachment'}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* RIGHT SIDE - Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={getConversationImage(selectedConversation)}
                    alt={getConversationName(selectedConversation)}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  {/* ✅ Removed emoji badge from header */}
                </div>
                <div>
                  <h3 className="font-bold">
                    {getConversationName(selectedConversation)}
                  </h3>
                  {selectedConversation.isGroup ? (
                    <p className="text-xs text-gray-500">
                      {selectedConversation.participants.length} members
                    </p>
                  ) : (
                    <p className={`text-xs ${
                      isUserOnline(selectedConversation.participants.find(p => p._id !== user._id)?._id) 
                        ? 'text-green-500' 
                        : 'text-gray-500'
                    }`}>
                      {isUserOnline(selectedConversation.participants.find(p => p._id !== user._id)?._id) 
                        ? "Online" 
                        : "Offline"
                      }
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.map((msg) => {
                const isOwn = msg.sender._id === user._id;
                return (
                  <div key={msg._id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div className={`flex gap-2 max-w-[70%] ${isOwn ? "flex-row-reverse" : ""}`}>
                      <img
                        src={msg.sender.profileImage ? `http://localhost:5000${msg.sender.profileImage}` : "/default-avatar.png"}
                        alt={msg.sender.fullName}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                      />
                      <div>
                        {!isOwn && selectedConversation.isGroup && (
                          <p className="text-xs text-gray-500 mb-1">{msg.sender.fullName}</p>
                        )}
                        
                        <div className="relative group">
                          <div className={`rounded-lg p-3 ${
                            isOwn ? "bg-indigo-600 text-white" : "bg-white text-gray-900 border border-gray-200"
                          }`}>
                            {msg.messageType === "text" && <p>{msg.content}</p>}
                            {msg.messageType === "image" && (
                              <div>
                                <img
                                  src={`http://localhost:5000${msg.fileUrl}`}
                                  alt="Sent image"
                                  className="max-w-xs rounded cursor-pointer"
                                  onClick={() => window.open(`http://localhost:5000${msg.fileUrl}`, '_blank')}
                                />
                                {msg.content && <p className="mt-2">{msg.content}</p>}
                              </div>
                            )}
                            {msg.messageType === "file" && (
                              <a
                                href={`http://localhost:5000${msg.fileUrl}`}
                                download={msg.fileName}
                                className="flex items-center gap-2 hover:underline"
                              >
                                📎 {msg.fileName}
                              </a>
                            )}
                            {msg.messageType === "audio" && (
                              <div>
                                <audio controls className="max-w-xs">
                                  <source src={`http://localhost:5000${msg.fileUrl}`} type="audio/wav" />
                                </audio>
                                {msg.duration && (
                                  <p className="text-xs mt-1">Duration: {formatTime(msg.duration)}</p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* ✅ Emoji Reaction Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowEmojiPicker(showEmojiPicker === msg._id ? null : msg._id);
                            }}
                            className="absolute -top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-full p-1 shadow-md hover:shadow-lg border border-gray-200"
                            title="React to message"
                          >
                            <FiSmile size={14} className="text-gray-600" />
                          </button>

                          {/* ✅ Emoji Picker Popup - Instagram/Messenger style */}
                          {showEmojiPicker === msg._id && (
                            <div 
                              className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-2xl px-2 py-1.5 flex gap-1 border-2 border-gray-200"
                              style={{
                                zIndex: 9999,
                                minWidth: 'fit-content'
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {emojis.map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleReaction(msg._id, emoji);
                                  }}
                                  className="hover:bg-gray-100 p-1.5 rounded-full text-lg transition transform hover:scale-125 active:scale-110"
                                  title={`React with ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* ✅ Display Reactions */}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {Object.entries(
                              msg.reactions.reduce((acc, r) => {
                                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                                return acc;
                              }, {})
                            ).map(([emoji, count]) => (
                              <span 
                                key={emoji} 
                                className="text-xs bg-white border border-gray-300 rounded-full px-2 py-0.5 shadow-sm hover:shadow-md transition cursor-pointer"
                                title={`${count} reaction${count > 1 ? 's' : ''}`}
                              >
                                {emoji} {count}
                              </span>
                            ))}
                          </div>
                        )}

                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {activeTypingUsers.length > 0 && (
                <div className="text-sm text-gray-500 italic">
                  {activeTypingUsers.join(", ")} {activeTypingUsers.length === 1 ? "is" : "are"} typing...
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {!archived && (
              <div className="p-4 border-t border-gray-200 bg-white">
                {recording ? (
                  <div className="flex items-center gap-4 bg-red-50 p-4 rounded-lg">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="font-mono text-lg">{formatTime(recordingTime)}</span>
                    <button
                      onClick={stopRecording}
                      className="ml-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Send Voice Message
                    </button>
                    <button
                      onClick={() => {
                        setRecording(false);
                        if (recordingIntervalRef.current) {
                          clearInterval(recordingIntervalRef.current);
                        }
                        if (mediaRecorderRef.current) {
                          mediaRecorderRef.current.stop();
                        }
                      }}
                      className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 items-center">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingFile}
                      className="p-2 hover:bg-gray-100 rounded-full transition"
                      title="Attach file"
                    >
                      <FiPaperclip size={20} className="text-gray-600" />
                    </button>
                    <button
                      type="button"
                      onClick={startRecording}
                      className="p-2 hover:bg-gray-100 rounded-full transition"
                      title="Record voice message"
                    >
                      <FiMic size={20} className="text-gray-600" />
                    </button>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleTyping();
                      }}
                      onKeyPress={handleKeyPress}
                      placeholder="Type a message..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                      className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      <FiSend size={20} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500 bg-gray-50">
            <div className="text-center">
              <FiSearch size={64} className="mx-auto mb-4 text-gray-300" />
              <p className="text-xl font-semibold mb-2">Select a conversation</p>
              <p className="text-sm">Choose from your existing conversations or start a new one</p>
            </div>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Start New Chat</h3>
              <button onClick={() => setShowNewChat(false)}>
                <FiX size={24} className="text-gray-500 hover:text-gray-700" />
              </button>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {members.map((member) => {
                const isOnline = isUserOnline(member._id);
                return (
                  <div
                    key={member._id}
                    onClick={() => handleStartChat(member._id)}
                    className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <div className="relative">
                      <img
                        src={member.profileImage ? `http://localhost:5000${member.profileImage}` : "/default-avatar.png"}
                        alt={member.fullName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{member.fullName}</p>
                      <p className="text-sm text-gray-500">{member.email}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Create Group Chat</h3>
              <button onClick={() => {
                setShowCreateGroup(false);
                setGroupName("");
                setSelectedMembers([]);
              }}>
                <FiX size={24} className="text-gray-500 hover:text-gray-700" />
              </button>
            </div>
            
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (required) *"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            
            <p className="text-sm font-medium text-gray-700 mb-2">
              Select members (minimum 2 required):
            </p>
            
            <div className="space-y-2 max-h-64 overflow-y-auto mb-4 border rounded-lg p-2">
              {members.length === 0 ? (
                <p className="text-center text-gray-500 py-4">No members available</p>
              ) : (
                members.map((member) => (
                  <label 
                    key={member._id} 
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition ${
                      selectedMembers.includes(member._id) 
                        ? 'bg-indigo-50 border-2 border-indigo-300' 
                        : 'hover:bg-gray-50 border-2 border-transparent'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(member._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedMembers([...selectedMembers, member._id]);
                        } else {
                          setSelectedMembers(selectedMembers.filter(id => id !== member._id));
                        }
                      }}
                      className="w-5 h-5 text-indigo-600"
                    />
                    <img
                      src={member.profileImage ? `http://localhost:5000${member.profileImage}` : "/default-avatar.png"}
                      alt={member.fullName}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{member.fullName}</p>
                      <p className="text-xs text-gray-500">{member.email}</p>
                    </div>
                    {selectedMembers.includes(member._id) && (
                      <span className="text-indigo-600 font-bold">✓</span>
                    )}
                  </label>
                ))
              )}
            </div>

            {/* Selected Count */}
            <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <span className="font-bold">{selectedMembers.length}</span> member(s) selected
                {selectedMembers.length < 2 && (
                  <span className="text-red-600 ml-2">
                    (Need at least 2 members)
                  </span>
                )}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowCreateGroup(false);
                  setGroupName("");
                  setSelectedMembers([]);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateGroup}
                disabled={!groupName.trim() || selectedMembers.length < 2}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  !groupName.trim() || selectedMembers.length < 2
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                Create Group ({selectedMembers.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}