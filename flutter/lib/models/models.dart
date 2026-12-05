class AuthorProfile {
  final String id;
  final String name;
  final String handle;
  final String affiliation;
  final String role;
  final String avatarInitials;

  const AuthorProfile({
    required this.id,
    required this.name,
    required this.handle,
    required this.affiliation,
    required this.role,
    required this.avatarInitials,
  });

  factory AuthorProfile.fromJson(Map<String, dynamic> json) => AuthorProfile(
        id: json['id'] ?? '',
        name: json['name'] ?? '',
        handle: json['handle'] ?? '',
        affiliation: json['affiliation'] ?? '',
        role: json['role'] ?? 'researcher',
        avatarInitials: json['avatarInitials'] ?? 'SF',
      );
}

class PublicationItem {
  final String id;
  final String slug;
  final String kind;
  final String title;
  final String subtitle;
  final String category;
  final List<String> tags;
  final int readingTimeMin;
  final String contentMarkdown;
  final String? abstractText;
  final List<String> coAuthors;
  final String? venue;
  final String? doiOrArxiv;
  final String? bibtex;
  final List<String> references;
  int upvotesCount;
  int commentsCount;
  bool bookmarked;
  bool upvoted;
  final AuthorProfile author;

  PublicationItem({
    required this.id,
    required this.slug,
    required this.kind,
    required this.title,
    required this.subtitle,
    required this.category,
    required this.tags,
    required this.readingTimeMin,
    required this.contentMarkdown,
    this.abstractText,
    required this.coAuthors,
    this.venue,
    this.doiOrArxiv,
    this.bibtex,
    required this.references,
    required this.upvotesCount,
    required this.commentsCount,
    required this.bookmarked,
    required this.upvoted,
    required this.author,
  });

  factory PublicationItem.fromJson(Map<String, dynamic> json) => PublicationItem(
        id: json['id'] ?? '',
        slug: json['slug'] ?? '',
        kind: json['kind'] ?? 'article',
        title: json['title'] ?? '',
        subtitle: json['subtitle'] ?? '',
        category: json['category'] ?? 'Engineering',
        tags: List<String>.from(json['tags'] ?? []),
        readingTimeMin: (json['readingTimeMin'] as num?)?.toInt() ?? 5,
        contentMarkdown: json['contentMarkdown'] ?? '',
        abstractText: json['abstract'],
        coAuthors: List<String>.from(json['coAuthors'] ?? []),
        venue: json['venue'],
        doiOrArxiv: json['doiOrArxiv'],
        bibtex: json['bibtex'],
        references: List<String>.from(json['references'] ?? []),
        upvotesCount: (json['upvotesCount'] as num?)?.toInt() ?? 0,
        commentsCount: (json['commentsCount'] as num?)?.toInt() ?? 0,
        bookmarked: json['bookmarked'] == true,
        upvoted: json['upvoted'] == true,
        author: AuthorProfile.fromJson((json['author'] as Map<String, dynamic>?) ?? {}),
      );
}

class CommentItem {
  final String id;
  final String body;
  final String authorName;
  final String authorAffiliation;

  const CommentItem({
    required this.id,
    required this.body,
    required this.authorName,
    required this.authorAffiliation,
  });

  factory CommentItem.fromJson(Map<String, dynamic> json) => CommentItem(
        id: json['id'] ?? '',
        body: json['body'] ?? '',
        authorName: json['authorName'] ?? '',
        authorAffiliation: json['authorAffiliation'] ?? '',
      );
}
