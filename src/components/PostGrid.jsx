import PostCard from "./PostCard";

export default function PostGrid({ posts, language, emptyText = "No posts found." }) {
  if (!posts.length) {
    return <p className="muted">{emptyText}</p>;
  }

  return (
    <div className="post-grid">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} language={language} />
      ))}
    </div>
  );
}
