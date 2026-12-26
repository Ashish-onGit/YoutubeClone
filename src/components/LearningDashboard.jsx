import {
  BookOpen,
  Compass,
  ListVideo,
  PictureInPicture2,
  Sparkles,
  UserRound,
} from "lucide-react";

const QUICK_TOPICS = [
  { label: "JavaScript Full Course", query: "javascript full course", type: "all" },
  { label: "React Tutorials", query: "react tutorial", type: "playlist" },
  { label: "Python for Beginners", query: "python for beginners", type: "all" },
  { label: "Data Structures & DSA", query: "data structures and algorithms", type: "playlist" },
  { label: "System Design", query: "system design interview", type: "video" },
  { label: "UI / UX Design", query: "ui ux design course", type: "all" },
];

const HIGHLIGHTS = [
  {
    icon: ListVideo,
    title: "Structured Playlists",
    description:
      "Watch complete courses and playlists with a built-in track queue.",
  },
  {
    icon: UserRound,
    title: "Creator Channels",
    description:
      "Explore banners, playlists, latest uploads, and search inside any channel.",
  },
  {
    icon: PictureInPicture2,
    title: "Floating Mini-Player",
    description:
      "Minimize, drag, and resize your lecture while browsing the next topic.",
  },
];

export default function LearningDashboard({ onPickTopic }) {
  return (
    <section className="mx-auto mt-6 max-w-5xl space-y-5 sm:mt-8 sm:space-y-6">
      {/* Hero Glass Card */}
      <div className="glass-panel relative overflow-hidden rounded-2xl px-5 py-6 sm:rounded-3xl sm:px-10 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-fuchsia-500/15 blur-3xl"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Distraction-free learning</span>
          </span>

          <h1 className="mt-4 max-w-2xl text-xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Learn deeply with clean video playlists and channels.
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Search lectures, full courses, and creator channels without
            recommendation feeds, comments, or clutter.
          </p>

          {/* Quick Study Topics */}
          <div className="mt-5 sm:mt-6">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Compass className="h-3.5 w-3.5" />
              <span>Quick study topics</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => onPickTopic(topic.query, topic.type)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-primary)] backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] sm:px-3.5 sm:text-xs"
                >
                  <BookOpen className="h-3.5 w-3.5 opacity-75" />
                  <span>{topic.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
          <div key={title} className="glass-card rounded-2xl p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-3.5 text-sm font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
