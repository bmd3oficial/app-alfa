"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, Trash2, Edit2, Check, X, MoreVertical } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import api from "@/lib/api";

interface Comment {
  id: number;
  text: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
  created_at: string;
  updated_at?: string;
}

interface CommentsProps {
  entityId: number;
  entityType: "vehicle" | "driver" | "implement" | "supply";
  currentUser?: {
    id: number;
    name: string;
    email: string;
  };
}

export function Comments({ entityId, entityType, currentUser }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [showCommentMenu, setShowCommentMenu] = useState<number | null>(null);

  // Load comments
  const loadComments = useCallback(async () => {
    setIsLoading(true);
    try {
      const endpoint = entityType === "vehicle" ? "vehicles" :
                     entityType === "driver" ? "drivers" :
                     entityType === "supply" ? "supplies" : "implements";

      const response = await api.get(`/api/v1/fleet/${endpoint}/${entityId}/comments`);
      const data = response.data?.data ?? response.data;
      setComments(data);
    } catch (error) {
      console.error("Error loading comments:", error);
    } finally {
      setIsLoading(false);
    }
  }, [entityId, entityType]);

  // Submit new comment
  const handleSubmitComment = async () => {
    if (!newComment.trim()) {
      toast.error("Digite um comentário");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = entityType === "vehicle" ? "vehicles" :
                     entityType === "driver" ? "drivers" :
                     entityType === "supply" ? "supplies" : "implements";

      const response = await api.post(`/api/v1/fleet/${endpoint}/${entityId}/comments`, {
        text: newComment.trim(),
      });

      const newCommentData = response.data;
      setComments([newCommentData, ...comments]);
      setNewComment("");
      toast.success("Comentário adicionado com sucesso!");
    } catch (error: unknown) {
      console.error("Error submitting comment:", error);
      let errorMessage = "Erro ao adicionar comentário";
      
      try {
        if (error && typeof error === 'object' && 'response' in error && 
            error.response && typeof error.response === 'object' && 'data' in error.response &&
            error.response.data && typeof error.response.data === 'object' && 'detail' in error.response.data) {
          const detail = (error.response.data as { detail: string }).detail;
          errorMessage = typeof detail === 'string' ? detail : String(detail);
        }
      } catch (parseError) {
        console.error('Erro ao processar mensagem de erro:', parseError);
      }
      
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit comment
  const handleEditComment = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
    setShowCommentMenu(null);
  };

  const handleSaveEditComment = async () => {
    if (!editingCommentText.trim() || !editingCommentId) return;

    try {
      const response = await api.put(`/api/v1/fleet/comments/${editingCommentId}`, {
        text: editingCommentText.trim()
      });
      
      setComments(prev => prev.map(comment => 
        comment.id === editingCommentId ? { ...comment, text: editingCommentText.trim() } : comment
      ));
      setEditingCommentId(null);
      setEditingCommentText("");
      toast.success("Comentário atualizado!");
    } catch (error) {
      console.error("Error updating comment:", error);
      toast.error("Erro ao atualizar comentário");
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
  };

  // Delete comment
  const handleDeleteComment = async (commentId: number) => {
    try {
      await api.delete(`/api/v1/fleet/comments/${commentId}`);
      setComments(comments.filter(comment => comment.id !== commentId));
      setShowCommentMenu(null);
      toast.success("Comentário excluído com sucesso!");
    } catch (error: unknown) {
      console.error("Error deleting comment:", error);
      let errorMessage = "Erro ao excluir comentário";
      
      try {
        if (error && typeof error === 'object' && 'response' in error && 
            error.response && typeof error.response === 'object' && 'data' in error.response &&
            error.response.data && typeof error.response.data === 'object' && 'detail' in error.response.data) {
          const detail = (error.response.data as { detail: string }).detail;
          errorMessage = typeof detail === 'string' ? detail : String(detail);
        }
      } catch (parseError) {
        console.error('Erro ao processar mensagem de erro:', parseError);
      }
      
      toast.error(errorMessage);
    }
  };

  // Load comments on mount
  useEffect(() => {
    loadComments();
  }, [loadComments]);

  // Close comment menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest('.comment-menu')) {
        setShowCommentMenu(null);
      }
    };

    if (showCommentMenu !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCommentMenu]);

  return (
    <div className="flex flex-col h-full">
      <h3 className="font-semibold text-gray-700 text-lg mb-4">Comentários</h3>
      
      {/* Comments list */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-2 mb-4">
        {isLoading ? (
          <div className="text-center text-gray-500 py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500 mx-auto"></div>
            <p className="mt-2 text-sm">Carregando comentários...</p>
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <p className="text-sm">Nenhum comentário ainda</p>
            <p className="text-xs mt-1">Seja o primeiro a comentar!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex items-start gap-3">
              <Avatar className="h-8 w-8 bg-red-800">
                <AvatarImage src="" />
                <AvatarFallback className="bg-red-800 text-white text-xs">
                  {comment.user?.name?.substring(0, 2).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-gray-900">
                    {comment.user?.name || 'Usuário'}
                  </span>
                  <span className="text-xs text-gray-500">
                    {format(new Date(comment.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </span>
                </div>
                {editingCommentId === comment.id ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      value={editingCommentText}
                      onChange={(e) => setEditingCommentText(e.target.value)}
                      className="text-sm"
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveEditComment()}
                    />
                    <Button size="sm" onClick={handleSaveEditComment} className="h-8 w-8 p-0">
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={handleCancelEdit} className="h-8 w-8 p-0">
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700 mt-1">{comment.text}</p>
                )}
              </div>
              {/* Mostrar menu para todos os comentários por enquanto - TODO: implementar auth correta */}
              {(currentUser && comment.user?.id === currentUser.id) || true ? (
                <div className="relative comment-menu">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowCommentMenu(showCommentMenu === comment.id ? null : comment.id)}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                  {showCommentMenu === comment.id && (
                    <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1 min-w-[120px]">
                      <button
                        onClick={() => handleEditComment(comment)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                      >
                        <Edit2 className="w-4 h-4" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                      >
                        <Trash2 className="w-4 h-4" />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>

      {/* Add comment form */}
      <div className="relative">
        <Input
          placeholder="Adicionar comentário..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmitComment();
            }
          }}
          className="bg-gray-100 border-none pr-10 text-base px-4 py-3 rounded-lg placeholder:text-gray-400"
          disabled={isSubmitting}
        />
        <Button
          size="icon"
          onClick={handleSubmitComment}
          disabled={isSubmitting || !newComment.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 bg-red-500 text-white h-8 w-8 rounded-md shadow-md hover:bg-red-600 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </div>
  );
} 