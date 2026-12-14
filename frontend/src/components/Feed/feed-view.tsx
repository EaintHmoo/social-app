import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Composer } from '@/components/Feed/composer';
import { StoriesRail } from '@/components/Feed/stories-rail';
import { PostCard } from '@/components/Feed/post-card';
import { Loader2 } from 'lucide-react';
import type { PostVisibility } from '@/types/post';
import { errorMessage } from '@/services/ApiError';
import { createPost, postList } from '@/features/post/api';
import { ToastDialog, type ToastState } from '@/components/Feed/toast-dialog';

const POSTS_QUERY_KEY = ['posts'] as const;

export function FeedView() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<ToastState>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isLoading,
    refetch,
  } = useInfiniteQuery({
    queryKey: POSTS_QUERY_KEY,
    queryFn: ({ pageParam, signal }) => {
      return postList({ cursor: pageParam, limit: 3 }, signal);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
  });
  const posts = data?.pages.flatMap((page) => page.items) ?? [];
  const loadError = isError ? errorMessage(error) : null;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isError || isFetchingNextPage) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage();
    }, { rootMargin: '200px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isError, isFetchingNextPage, posts.length]);

  const handleNewPost = async (text: string, visibility: PostVisibility) => {
    setToast(null);
    try {
      const created = await createPost({ body: text, visibility });
      queryClient.setQueryData(POSTS_QUERY_KEY, (current: typeof data) => {
        if (!current || current.pages.length === 0) return current;
        return {
          ...current,
          pages: current.pages.map((page, index) => index === 0
            ? { ...page, items: [created, ...page.items] }
            : page),
        };
      });
      await queryClient.invalidateQueries({ queryKey: POSTS_QUERY_KEY });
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
        {isLoading && (
          <div className="flex justify-center py-6 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading posts" />
          </div>
        )}
        {posts.map((post) => <PostCard key={post.id} post={post} />)}
        {loadError && (
          <div className="flex flex-col items-center gap-2 py-4 text-sm text-muted-foreground">
            <p>{loadError}</p>
            <button
              onClick={() => void refetch()}
              className="rounded-full border border-border px-4 py-2 font-medium hover:bg-accent hover:text-foreground"
            >
              Try again
            </button>
          </div>
        )}
        {isFetchingNextPage && (
          <div className="flex justify-center py-6 text-muted-foreground" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading more posts" />
          </div>
        )}
        {hasNextPage && !isLoading && <div ref={sentinelRef} className="h-1" aria-hidden="true" />}
        {!hasNextPage && posts.length > 0 && (
          <p className="py-5 text-center text-sm text-muted-foreground">You’re all caught up.</p>
        )}
        {!isLoading && posts.length === 0 && (
          !loadError && <p className="rounded-xl border border-border bg-card/60 p-6 text-center text-sm text-muted-foreground">
            No posts yet. Share something with your network.
          </p>
        )}
      </div>

    </div>
  );
}
