import { useCallback, useEffect, useRef, useState } from 'react';
import { Composer } from '@/components/Feed/composer';
import { StoriesRail } from '@/components/Feed/stories-rail';
import { PostCard } from '@/components/Feed/post-card';
import { Loader2 } from 'lucide-react';
import type { PostVisibility, PostResponse } from '@/types/post';
import { errorMessage } from '@/services/ApiError';
import { createPost, postList } from '@/features/post/api';
import { ToastDialog, type ToastState } from '@/components/Feed/toast-dialog';

export function FeedView() {
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchPage = useCallback(async (
    cursor: string | null,
    signal?: AbortSignal,
    replace = false,
  ) => {
    if (loadingRef.current || (!replace && !hasMoreRef.current)) return;
    loadingRef.current = true;
    const requestId = ++requestIdRef.current;
    setLoadError(null);
    if (replace) setLoading(true);
    else setLoadingMore(true);

    try {
      const page = await postList({ cursor, limit: 3 }, signal);
      if (signal?.aborted) return;
      setPosts((current) => replace ? page.items : [...current, ...page.items]);
      cursorRef.current = page.next_cursor;
      hasMoreRef.current = page.next_cursor !== null;
      setHasMore(hasMoreRef.current);
    } catch (err) {
      if (!signal?.aborted) setLoadError(errorMessage(err));
    } finally {
      if (requestId === requestIdRef.current) {
        loadingRef.current = false;
      }
      if (!signal?.aborted && requestId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchPage(null, controller.signal, true);
    return () => {
      controller.abort();
      if (loadingRef.current) {
        loadingRef.current = false;
        requestIdRef.current += 1;
      }
    };
  }, [fetchPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loadError) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchPage(cursorRef.current);
    }, { rootMargin: '200px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchPage, hasMore, loadError, loading, posts.length]);

  const handleNewPost = async (text: string, visibility: PostVisibility) => {
    setToast(null);
    try {
      const created = await createPost({ body: text, visibility });
      setPosts((current) => [created, ...current]);
      setToast({ type: 'success', message: 'Your post was published.' });
    } catch (err) {
      const message = errorMessage(err);
      setToast({ type: 'error', message });
      throw err;
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 py-5">
      <StoriesRail />
      <Composer onPost={handleNewPost} />
      {toast && <ToastDialog toast={toast} onDismiss={() => setToast(null)} />}
      <div className="space-y-4">
        {loading && (
          <div className="flex justify-center py-6 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading posts" />
          </div>
        )}
        {posts.map((post) => <PostCard key={post.id} post={post} />)}
        {loadError && (
          <div className="flex flex-col items-center gap-2 py-4 text-sm text-muted-foreground">
            <p>{loadError}</p>
            <button
              onClick={() => void fetchPage(cursorRef.current, undefined, posts.length === 0)}
              className="rounded-full border border-border px-4 py-2 font-medium hover:bg-accent hover:text-foreground"
            >
              Try again
            </button>
          </div>
        )}
        {loadingMore && (
          <div className="flex justify-center py-6 text-muted-foreground" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading more posts" />
          </div>
        )}
        {hasMore && !loading && <div ref={sentinelRef} className="h-1" aria-hidden="true" />}
        {!hasMore && posts.length > 0 && (
          <p className="py-5 text-center text-sm text-muted-foreground">You’re all caught up.</p>
        )}
        {!loading && posts.length === 0 && (
          !loadError && <p className="rounded-xl border border-border bg-card/60 p-6 text-center text-sm text-muted-foreground">
            No posts yet. Share something with your network.
          </p>
        )}
      </div>

    </div>
  );
}
