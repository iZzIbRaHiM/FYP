/**
 * Messaging Page - Week 2 Implementation
 * Secure patient-dentist communication
 */

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PaperAirplaneIcon, PaperClipIcon, PlusIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';
import { formatDistanceToNow } from 'date-fns';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { TextArea } from '../../components/common/TextArea';
import Button from '../../components/common/Button';
import EmojiPicker from '../../components/messaging/EmojiPicker';

// Types
interface Message {
  id: string;
  conversation: string;
  sender: string;
  sender_name: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  delivered_at: string | null;
  created_at: string;
  attachments: Attachment[];
  link_preview?: {
    url: string;
    title: string;
    description: string;
    image: string | null;
  } | null;
}

interface Attachment {
  id: string;
  file: string;
  file_name: string;
  file_size: number;
  file_size_display: string;
  file_type: string;
}

interface Conversation {
  id: string;
  subject: string;
  conversation_type: string;
  participants_names: string[];
  is_archived: boolean;
  last_message_preview: {
    content: string;
    sender: string;
    created_at: string;
  } | null;
  unread_count: number;
  last_message_at: string;
  created_at: string;
}

interface TypingUser {
  id: number;
  name: string;
}

const Messaging: React.FC = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [activeTab, setActiveTab] = useState<'inbox' | 'archived'>('inbox');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'recent' | 'oldest'>('recent');
  const [dragOver, setDragOver] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [isComposing, setIsComposing] = useState(false);
  const [showNewConversationModal, setShowNewConversationModal] = useState(false);
  const [newConvForm, setNewConvForm] = useState({
    subject: '',
    conversation_type: 'general',
    message: '',
    dentist: '',
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch dentists for new conversation
  const { data: dentists = [], isLoading: loadingDentists } = useQuery({
    queryKey: ['dentists'],
    queryFn: async () => {
      try {
        const response = await api.get('/accounts/users/?role=dentist');
        // Handle both paginated and non-paginated responses
        if (Array.isArray(response)) {
          return response;
        }
        if (response.results && Array.isArray(response.results)) {
          return response.results;
        }
        if (response.data) {
          if (Array.isArray(response.data)) {
            return response.data;
          }
          if (response.data.results && Array.isArray(response.data.results)) {
            return response.data.results;
          }
        }
        console.warn('Unexpected dentists response format:', response);
        return [];
      } catch (error) {
        console.error('Error fetching dentists:', error);
        return [];
      }
    },
  });

  // Fetch conversations
  const { data: conversations = [], isLoading: loadingConversations } = useQuery({
    queryKey: ['conversations', activeTab],
    queryFn: async () => {
      try {
        const response = await api.getConversations({ archived: activeTab === 'archived' });
        // Handle both paginated and non-paginated responses
        if (Array.isArray(response)) return response;
        if (response.results && Array.isArray(response.results)) return response.results;
        if (response.data) {
          if (Array.isArray(response.data)) return response.data;
          if (response.data.results && Array.isArray(response.data.results)) return response.data.results;
        }
        console.warn('Unexpected conversations response format:', response);
        return [];
      } catch (error) {
        console.error('Error fetching conversations:', error);
        toast.error('Failed to load conversations');
        return [];
      }
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch messages for selected conversation
  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ['messages', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return [];
      try {
        const response = await api.get(`/messaging/messages/`, {
          params: { conversation: selectedConversation }
        });
        // Handle both paginated and non-paginated responses
        if (Array.isArray(response)) {
          return response;
        }
        if (response.results && Array.isArray(response.results)) {
          return response.results;
        }
        if (response.data) {
          if (Array.isArray(response.data)) {
            return response.data;
          }
          if (response.data.results && Array.isArray(response.data.results)) {
            return response.data.results;
          }
        }
        console.warn('Unexpected messages response format:', response);
        return [];
      } catch (error) {
        console.error('Error fetching messages:', error);
        return [];
      }
    },
    enabled: !!selectedConversation,
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!selectedConversation) throw new Error('No conversation selected');
      const response = await api.sendMessage(selectedConversation, content, files);
      return response;
    },
    onSuccess: () => {
      setNewMessage('');
      setFiles([]);
      queryClient.invalidateQueries({ queryKey: ['messages', selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: () => {
      toast.error('Failed to send message');
    },
  });

  // Mark message as read
  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: string) => {
      await api.post(`/messaging/messages/${messageId}/mark_read/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  // Archive conversation
  const archiveConversationMutation = useMutation({
    mutationFn: async (conversationId: string) => api.archiveConversation(conversationId),
    onSuccess: () => {
      toast.success('Conversation archived');
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (activeTab === 'inbox') setSelectedConversation(null);
    },
    onError: () => {
      toast.error('Failed to archive conversation');
    },
  });

  // Unarchive conversation
  const unarchiveConversationMutation = useMutation({
    mutationFn: async (conversationId: string) => api.unarchiveConversation(conversationId),
    onSuccess: () => {
      toast.success('Conversation moved to Inbox');
      queryClient.invalidateQueries({ queryKey: ['conversations', 'inbox'] });
      queryClient.invalidateQueries({ queryKey: ['conversations', 'archived'] });
      if (activeTab === 'archived') setSelectedConversation(null);
    },
    onError: () => {
      toast.error('Failed to unarchive conversation');
    },
  });

  // Create new conversation
  const createConversationMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        // Create conversation
        const conversation = await api.post('/messaging/conversations/', {
          subject: data.subject,
          conversation_type: data.conversation_type,
        });
        
        const conversationId = conversation.id;
        
        // Add dentist as participant
        await api.post(`/messaging/conversations/${conversationId}/add_participant/`, {
          user_id: data.dentist,
        });
        
        // Send first message if provided
        if (data.message && data.message.trim()) {
          await api.sendMessage(conversationId, data.message);
        }
        
        return conversation;
      } catch (error) {
        console.error('Error creating conversation:', error);
        throw error;
      }
    },
    onSuccess: (conversation) => {
      toast.success('Conversation created successfully');
      setShowNewConversationModal(false);
      setNewConvForm({
        subject: '',
        conversation_type: 'general',
        message: '',
        dentist: '',
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setSelectedConversation(conversation.id);
    },
    onError: (error: any) => {
      console.error('Failed to create conversation:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to create conversation';
      toast.error(errorMessage);
    },
  });

  // Unread count
  const { data: unreadData } = useQuery({
    queryKey: ['messages', 'unread_count'],
    queryFn: async () => {
      try {
        const res = await api.get('/messaging/messages/unread_count/');
        return res;
      } catch {
        return { unread_count: 0 };
      }
    },
    refetchInterval: 15000,
  });
  const unreadCount = unreadData?.unread_count ?? 0;

  // Fetch typing indicators for selected conversation
  const { data: typingData } = useQuery({
    queryKey: ['typing', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return { typing_users: [] };
      return await api.getTypingIndicators(selectedConversation);
    },
    enabled: !!selectedConversation,
    refetchInterval: 2000,
  });

  useEffect(() => {
    if (typingData?.typing_users) {
      setTypingUsers(typingData.typing_users);
    }
  }, [typingData]);

  // Send typing indicator
  const sendTypingIndicator = async (typing: boolean) => {
    if (!selectedConversation) return;
    try {
      await api.setTypingStatus(selectedConversation, typing);
    } catch (error) {
      console.error('Error sending typing indicator:', error);
    }
  };

  // Handle typing in message input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    
    if (!isComposing) {
      setIsComposing(true);
      sendTypingIndicator(true);
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing indicator after 1 second of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setIsComposing(false);
      sendTypingIndicator(false);
    }, 1000);
  };

  // Cleanup typing indicator on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (selectedConversation) {
        sendTypingIndicator(false);
      }
    };
  }, [selectedConversation, sendTypingIndicator]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark unread messages as read when conversation is selected
  useEffect(() => {
    if (messages.length > 0 && user?.id) {
      messages.forEach((msg: Message) => {
        if (!msg.is_read && msg.sender !== user?.id) {
          markAsReadMutation.mutate(msg.id);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, user?.id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() && selectedConversation) {
      // Clear typing indicator immediately
      setIsComposing(false);
      sendTypingIndicator(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      sendMessageMutation.mutate(newMessage.trim());
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    // Basic client validation: allow images and pdf only
    const allowed = picked.filter(f => /^(image\/.+|application\/pdf)$/.test(f.type))
    setFiles(allowed);
  };

  const handleRemoveFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    // Trigger typing indicator
    if (!isComposing) {
      setIsComposing(true);
      sendTypingIndicator(true);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      setIsComposing(false);
      sendTypingIndicator(false);
    }, 1000);
  };

  const handleDrop: React.DragEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    const allowed = dropped.filter(f => /^(image\/.+|application\/pdf)$/.test(f.type))
    if (allowed.length) setFiles(allowed);
  };

  const handleDragOver: React.DragEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    setDragOver(true);
  };
  const handleDragLeave: React.DragEventHandler<HTMLFormElement> = () => setDragOver(false);

  const handleCreateConversation = () => {
    if (!newConvForm.subject || !newConvForm.dentist) {
      toast.error('Please fill in all required fields');
      return;
    }
    createConversationMutation.mutate(newConvForm);
  };

  const conversationTypes = [
    { value: 'general', label: 'General Inquiry' },
    { value: 'consultation', label: 'Consultation' },
    { value: 'follow_up', label: 'Follow-up' },
    { value: 'emergency', label: 'Emergency' },
  ];

  const selectedConv = conversations.find((c: Conversation) => c.id === selectedConversation);

  // Derived conversations (filtered + sorted)
  const displayedConversations: Conversation[] = React.useMemo(() => {
    let list = Array.isArray(conversations) ? [...conversations] : [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) =>
        c.subject.toLowerCase().includes(q) ||
        c.participants_names.join(' ').toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const aTime = new Date(a.last_message_at || a.created_at).getTime();
      const bTime = new Date(b.last_message_at || b.created_at).getTime();
      return sortOrder === 'recent' ? bTime - aTime : aTime - bTime;
    });
    return list;
  }, [conversations, search, sortOrder]);

  if (loadingConversations) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-gray-100">
      {/* Sidebar with tabs */}
      <div className="w-1/3 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Messages</h2>
            <button
              onClick={() => setShowNewConversationModal(true)}
              className="p-2 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
              title="New conversation"
            >
              <PlusIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="flex gap-2 mt-3 items-center">
            <button
              className={`px-3 py-1 rounded-full text-sm ${activeTab==='inbox'?'bg-blue-600 text-white':'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}
              onClick={() => { setActiveTab('inbox'); setSelectedConversation(null); }}
            >
              Inbox {unreadCount>0 && activeTab==='inbox' && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">{unreadCount}</span>
              )}
            </button>
            <button
              className={`px-3 py-1 rounded-full text-sm ${activeTab==='archived'?'bg-blue-600 text-white':'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'}`}
              onClick={() => { setActiveTab('archived'); setSelectedConversation(null); }}
            >
              Archived
            </button>
            <div className="flex-1" />
            <input
              placeholder="Search..."
              value={search}
              onChange={(e)=>setSearch(e.target.value)}
              className="px-2 py-1 text-sm border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600"
            />
            <select
              value={sortOrder}
              onChange={(e)=>setSortOrder(e.target.value as any)}
              className="px-2 py-1 text-sm border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600"
            >
              <option value="recent">Most recent</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            {displayedConversations.length} {activeTab==='archived'?'archived':'active'} conversations
          </p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {displayedConversations.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">No {activeTab==='archived'?'archived':''} conversations</p>
            </div>
          ) : (
            displayedConversations
              .map((conversation: Conversation) => (
                <div
                  key={conversation.id}
                  onClick={() => setSelectedConversation(conversation.id)}
                  className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedConversation === conversation.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {conversation.subject}
                        </h3>
                        {activeTab==='inbox' && conversation.unread_count > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {conversation.unread_count}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {conversation.participants_names.join(', ')}
                      </p>
                      {conversation.last_message_preview && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 truncate">
                          {conversation.last_message_preview.content}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">
                        {conversation.last_message_preview &&
                          formatDistanceToNow(new Date(conversation.last_message_preview.created_at), {
                            addSuffix: true,
                          })}
                      </span>
                      {activeTab==='inbox' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); archiveConversationMutation.mutate(conversation.id); }}
                          className="px-2 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); unarchiveConversationMutation.mutate(conversation.id); }}
                          className="px-2 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200"
                        >
                          Unarchive
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Messages Panel */}
      <div className="flex-1 flex flex-col bg-white dark:bg-gray-800">
        {selectedConversation && selectedConv ? (
          <>
            {/* Conversation Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{selectedConv.subject}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedConv.participants_names.join(', ')}</p>
              </div>
              {selectedConv.is_archived ? (
                <button
                  onClick={() => unarchiveConversationMutation.mutate(selectedConversation)}
                  className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200"
                  title="Unarchive conversation"
                >
                  Unarchive
                </button>
              ) : (
                <button
                  onClick={() => archiveConversationMutation.mutate(selectedConversation)}
                  className="px-3 py-2 text-sm rounded bg-gray-100 hover:bg-gray-200"
                  title="Archive conversation"
                >
                  Archive
                </button>
              )}
            </div>

            {/* Messages List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingMessages ? (
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : messages.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400">No messages yet. Start the conversation!</p>
              ) : (
                messages.map((message: Message) => {
                  const isOwnMessage = message.sender === user?.id;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-md ${isOwnMessage ? 'order-1' : 'order-2'}`}>
                        <div
                          className={`rounded-lg px-4 py-2 shadow-sm ${
                            isOwnMessage
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600'
                          }`}
                        >
                          {!isOwnMessage && (
                            <p className="text-xs font-semibold mb-1 opacity-70">{message.sender_name}</p>
                          )}
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          
                          {/* Link Preview */}
                          {message.link_preview && (
                            <a
                              href={message.link_preview.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`block mt-2 p-2 rounded border ${
                                isOwnMessage
                                  ? 'border-blue-400 bg-blue-500/20'
                                  : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800'
                              }`}
                            >
                              {message.link_preview.image && (
                                <img src={message.link_preview.image} alt="" className="w-full h-32 object-cover rounded mb-2" />
                              )}
                              <p className="text-xs font-semibold">{message.link_preview.title}</p>
                              {message.link_preview.description && (
                                <p className="text-xs opacity-70 mt-1">{message.link_preview.description}</p>
                              )}
                            </a>
                          )}
                          
                          {/* Attachments */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.attachments.map((attachment: Attachment) => (
                                <a
                                  key={attachment.id}
                                  href={attachment.file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 text-xs ${
                                    isOwnMessage ? 'text-blue-100 hover:text-white' : 'text-blue-600 hover:text-blue-700'
                                  }`}
                                >
                                  <PaperClipIcon className="h-4 w-4" />
                                  {attachment.file_name} ({attachment.file_size_display})
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                        
                        {/* Message metadata (time, read receipts) */}
                        <div
                          className={`flex items-center gap-2 text-xs text-gray-400 mt-1 ${
                            isOwnMessage ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <span>
                            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                          </span>
                          {isOwnMessage && (
                            <span className="flex items-center gap-1">
                              {message.delivered_at ? (
                                message.is_read ? (
                                  <span className="text-blue-400 font-semibold" title={`Read at ${new Date(message.read_at!).toLocaleString()}`}>
                                    ✓✓
                                  </span>
                                ) : (
                                  <span className="text-gray-400" title={`Delivered at ${new Date(message.delivered_at).toLocaleString()}`}>
                                    ✓✓
                                  </span>
                                )
                              ) : (
                                <span className="text-gray-400" title="Sent">✓</span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              
              {/* Typing Indicator */}
              {typingUsers.length > 0 && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                      </div>
                      <span className="text-xs">
                        {typingUsers.map(u => u.name).join(', ')} {typingUsers.length > 1 ? 'are' : 'is'} typing...
                      </span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              {selectedConv.is_archived && (
                <div className="mb-3 text-sm text-yellow-800 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2">
                  This conversation is archived. Unarchive to send new messages.
                </div>
              )}
              <form
                onSubmit={handleSendMessage}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col gap-2 ${dragOver ? 'ring-2 ring-blue-400 rounded-lg p-2' : ''}`}
              >
                {/* File chips */}
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-2 pb-2 border-b border-gray-200 dark:border-gray-700">
                    {files.map((f, idx) => (
                      <span key={idx} className="inline-flex items-center gap-2 text-xs px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full">
                        <PaperClipIcon className="h-3 w-3" />
                        {f.name}
                        <button type="button" className="ml-1 text-blue-500 hover:text-blue-700 font-bold" onClick={() => handleRemoveFile(idx)}>×</button>
                      </span>
                    ))}
                  </div>
                )}
                
                <div className="flex gap-2 items-center">
                  <label className={`cursor-pointer inline-flex items-center gap-2 p-2 rounded-lg transition-colors ${selectedConv.is_archived ? 'opacity-50 cursor-not-allowed' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                    <input type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={handleFileChange} disabled={selectedConv.is_archived} />
                    <PaperClipIcon className="h-5 w-5" />
                  </label>
                  
                  <EmojiPicker onSelect={handleEmojiSelect} disabled={selectedConv.is_archived} />
                  
                  <input
                    type="text"
                    value={newMessage}
                    onChange={handleInputChange}
                    placeholder={dragOver? 'Drop files to attach...' : 'Type your message...'}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={selectedConv.is_archived}
                  />
                  <button
                    type="submit"
                    disabled={selectedConv.is_archived || !newMessage.trim() || sendMessageMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                  >
                    <PaperAirplaneIcon className="h-5 w-5" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400 text-lg">Select a conversation to start messaging</p>
              <p className="text-gray-400 text-sm mt-2">
                Choose from the list on the left or start a new conversation
              </p>
            </div>
          </div>
        )}
      </div>

      {/* New Conversation Modal */}
      <Modal
        open={showNewConversationModal}
        onClose={() => setShowNewConversationModal(false)}
        title="Start New Conversation"
      >
        <div className="space-y-4">
          {loadingDentists ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : dentists.length === 0 ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">No dentists available. Please contact support.</p>
            </div>
          ) : (
            <>
              <Select
                label="Select Dentist"
                options={[
                  { value: '', label: 'Choose a dentist...' },
                  ...dentists.map((d: any) => ({
                    value: d.id,
                    label: `Dr. ${d.first_name} ${d.last_name}${d.profile?.specialization ? ` - ${d.profile.specialization}` : ''}`,
                  })),
                ]}
                value={newConvForm.dentist}
                onChange={(e) => setNewConvForm({ ...newConvForm, dentist: e.target.value })}
                required
              />
              
              <Input
                label="Subject"
                value={newConvForm.subject}
                onChange={(e) => setNewConvForm({ ...newConvForm, subject: e.target.value })}
                placeholder="e.g., Question about my diagnosis"
                required
              />

              <Select
                label="Conversation Type"
                options={conversationTypes}
                value={newConvForm.conversation_type}
                onChange={(e) => setNewConvForm({ ...newConvForm, conversation_type: e.target.value })}
              />

              <TextArea
                label="Initial Message (Optional)"
                rows={4}
                value={newConvForm.message}
                onChange={(e) => setNewConvForm({ ...newConvForm, message: e.target.value })}
                placeholder="Type your message here..."
              />

              <div className="flex space-x-3 pt-4">
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setShowNewConversationModal(false)}
                  disabled={createConversationMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  fullWidth
                  onClick={handleCreateConversation}
                  disabled={!newConvForm.subject.trim() || !newConvForm.dentist || createConversationMutation.isPending}
                  loading={createConversationMutation.isPending}
                >
                  Start Conversation
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Messaging;

