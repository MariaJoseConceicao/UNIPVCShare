// Round profile picture. Without a picture it shows the first letter of the name.
// Usage: <Avatar name={user.name} url={user.avatar_url} className="h-10 w-10" />
export default function Avatar({ name, url, className = 'h-10 w-10' }) {
  const shape = `${className} shrink-0 rounded-full`;

  if (url) {
    return <img src={url} alt={`${name || 'User'}'s profile picture`} className={`${shape} object-cover`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`${shape} inline-flex items-center justify-center bg-gray-900 font-semibold uppercase text-white`}
    >
      {Array.from(name?.trim() || '?')[0]}
    </span>
  );
}
