export type PublicationKind = 'article' | 'paper' | 'discussion';

export interface AuthorProfile {
  id: string;
  name: string;
  email?: string;
  handle: string;
  affiliation: string;
  role: string;
  bio?: string;
  expertise?: string[];
  orcid: string | null;
  avatarInitials: string;
  publicationsCount?: number;
  totalUpvotes?: number;
}

export interface ContentBlock {
  type: 'heading' | 'paragraph' | 'code' | 'callout';
  text: string;
  language?: string;
}

export interface PublicationItem {
  id: string;
  slug: string;
  kind: PublicationKind;
  authorId: string;
  title: string;
  subtitle: string;
  category: string;
  tags: string[];
  coverImage: string;
  readingTimeMin: number;
  contentMarkdown: string;
  blocks: ContentBlock[];
  abstract: string | null;
  coAuthors: string[];
  venue: string | null;
  publishedYear: number | null;
  doiOrArxiv: string | null;
  bibtex: string | null;
  references: string[];
  upvotesCount: number;
  viewsCount: number;
  commentsCount: number;
  isFeatured: boolean;
  createdAt: string;
  bookmarked?: boolean;
  upvoted?: boolean;
  author: AuthorProfile;
}

export interface CommentItem {
  id: string;
  publicationId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  upvotesCount: number;
  createdAt: string;
  authorName: string;
  authorHandle: string;
  authorAffiliation: string;
  authorInitials: string;
}
