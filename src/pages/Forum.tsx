import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ForumPost,
  ForumCategory,
  getStoredPosts,
  syncPostsFromSupabase,
  toggleUpvotePost,
  subscribeToForumUpdates,
} from "@/lib/forum-service";
import { ThreadCard } from "@/components/forum/ThreadCard";
import { CreateThreadModal } from "@/components/forum/CreateThreadModal";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  MessageSquare,
  Search,
  PlusCircle,
  TrendingUp,
  Clock,
  HelpCircle,
  CheckCircle2,
  Users,
  Sparkles,
  Flame,
  Filter,
  LogIn,
  Radio
} from "lucide-react";

type SortOption = "trending" | "latest" | "unanswered" | "solved";

const CATEGORIES: ("All" | ForumCategory)[] = [
  "All",
  "Option Entry",
  "Cutoff Movements",
  "College vs Branch",
  "Campus & Hostels",
  "Document Verification",
  "General Lounge",
];

const Forum: React.FC = () => {
  const navigate = useNavigate();
  const { user, signInWithGoogle } = useAuth();

  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<"All" | ForumCategory>("All");
  const [sortOption, setSortOption] = useState<SortOption>("trending");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(true);

  const refreshPosts = () => {
    setPosts(getStoredPosts());
    syncPostsFromSupabase().then((data) => {
      setPosts([...data]);
      setRealtimeConnected(true);
    });
  };

  useEffect(() => {
    refreshPosts();

    // Subscribe to realtime broadcast events
    const unsubscribe = subscribeToForumUpdates(() => {
      refreshPosts();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Filter & Sort Posts
  const filteredPosts = useMemo(() => {
    return posts
      .filter((post) => {
        const matchesCategory =
          selectedCategory === "All" || post.category === selectedCategory;

        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          post.title.toLowerCase().includes(q) ||
          post.content.toLowerCase().includes(q) ||
          post.tags.some((t) => t.toLowerCase().includes(q)) ||
          post.authorName.toLowerCase().includes(q);

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;

        if (sortOption === "trending") {
          return b.upvotes * 2 + b.replyCount - (a.upvotes * 2 + a.replyCount);
        }
        if (sortOption === "latest") {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortOption === "unanswered") {
          return a.replyCount - b.replyCount;
        }
        if (sortOption === "solved") {
          return (b.isSolved ? 1 : 0) - (a.isSolved ? 1 : 0);
        }
        return 0;
      });
  }, [posts, selectedCategory, searchQuery, sortOption]);

  const handleUpvote = (postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.info("Please sign in to upvote questions!", {
        description: "Sign in with Google to support helpful answers and topics.",
        action: {
          label: "Sign In",
          onClick: () => signInWithGoogle()
        }
      });
      return;
    }
    toggleUpvotePost(postId).then(() => {
      refreshPosts();
    });
  };

  const handleCardClick = (post: ForumPost) => {
    navigate(`/forum/${post.id}`);
  };

  const handlePostCreated = () => {
    refreshPosts();
  };

  const handleAskClick = () => {
    setIsCreateOpen(true);
  };

  const stats = useMemo(() => {
    const total = posts.length;
    const solved = posts.filter((p) => p.isSolved).length;
    const totalReplies = posts.reduce((acc, p) => acc + p.replyCount, 0);
    return { total, solved, totalReplies };
  }, [posts]);

  return (
    <div className="min-h-screen bg-[#101827] text-white pb-20">
      <SEO
        title="Student Discussion Forum | KCET Community"
        description="Ask questions about KCET cutoffs, option entry, college comparisons, and document verification with peer students and mentors."
        url="https://kcetcoded.dev/forum"
      />

      {/* Hero Header Section */}
      <div className="relative overflow-hidden border-b border-white/10 bg-background py-4 sm:py-6">

        <div className="max-w-6xl mx-auto space-y-6 relative z-10">
          <div className="cobalt-panel cobalt-heading flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-3xl font-semibold tracking-tight text-slate-100">
                Student Discussion Forum
              </h1>
              <p className="text-slate-400 text-sm sm:text-base max-w-2xl">
                Get real advice on option entry strategies, cutoff drops across rounds, campus life, and document verification.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={handleAskClick}
                size="lg"
                className="bg-white hover:bg-blue-50 text-blue-900 font-semibold rounded-md cursor-pointer"
              >
                <PlusCircle className="h-5 w-5 mr-2" />
                Ask a Question
              </Button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-xl">
            <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-bold font-mono text-white leading-tight">{stats.total}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">Discussions</div>
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-bold font-mono text-white leading-tight">{stats.solved}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">Solved</div>
              </div>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-bold font-mono text-white leading-tight">{stats.totalReplies}</div>
                <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">Answers</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto py-6 space-y-6">
        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-md text-xs font-semibold transition-colors duration-150 border cursor-pointer ${
                  isActive
                    ? "bg-[var(--action-blue)] text-white border-transparent"
                    : "bg-slate-900/60 text-slate-300 border-white/10 hover:border-white/20 hover:bg-slate-900"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search & Sort Header Controls */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search topics, colleges (e.g. RVCE), cutoffs, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white rounded-xl placeholder:text-muted-foreground focus:ring-primary text-sm"
            />
          </div>

          {/* Sort Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <Button
              variant={sortOption === "trending" ? "default" : "ghost"}
              size="sm"
              onClick={() => setSortOption("trending")}
              className={`rounded-md text-xs cursor-pointer ${
                sortOption === "trending"
                  ? "bg-[var(--action-blue)] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5 mr-1 text-amber-400" />
              Trending
            </Button>

            <Button
              variant={sortOption === "latest" ? "default" : "ghost"}
              size="sm"
              onClick={() => setSortOption("latest")}
              className={`rounded-md text-xs cursor-pointer ${
                sortOption === "latest"
                  ? "bg-[var(--action-blue)] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5 mr-1 text-indigo-400" />
              Latest
            </Button>

            <Button
              variant={sortOption === "unanswered" ? "default" : "ghost"}
              size="sm"
              onClick={() => setSortOption("unanswered")}
              className={`rounded-md text-xs cursor-pointer ${
                sortOption === "unanswered"
                  ? "bg-[var(--action-blue)] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 mr-1 text-cyan-400" />
              Unanswered
            </Button>

            <Button
              variant={sortOption === "solved" ? "default" : "ghost"}
              size="sm"
              onClick={() => setSortOption("solved")}
              className={`rounded-md text-xs cursor-pointer ${
                sortOption === "solved"
                  ? "bg-[var(--action-blue)] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-400" />
              Solved
            </Button>
          </div>
        </div>

        {/* Thread Feed List */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16 px-4 bg-slate-900/30 rounded-3xl border border-dashed border-white/10 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mx-auto text-slate-400">
              <Search className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No discussions found</h3>
              <p className="text-slate-400 text-sm max-w-sm mx-auto">
                No questions match your current category or search query. Be the first to start the discussion!
              </p>
            </div>
            <Button
              onClick={handleAskClick}
              className="bg-[var(--action-blue)] hover:bg-[var(--action-blue-hover)] text-white font-semibold rounded-xl text-xs px-5 cursor-pointer"
            >
              Ask a Question
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <ThreadCard
                key={post.id}
                post={post}
                onUpvote={handleUpvote}
                onClick={handleCardClick}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Thread Modal */}
      <CreateThreadModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onPostCreated={handlePostCreated}
      />
    </div>
  );
};

export default Forum;
