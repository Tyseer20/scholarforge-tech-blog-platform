import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/models.dart';
import '../state/app_state.dart';

class DetailScreen extends StatefulWidget {
  final AppState state;
  final PublicationItem publication;
  const DetailScreen({super.key, required this.state, required this.publication});

  @override
  State<DetailScreen> createState() => _DetailScreenState();
}

class _DetailScreenState extends State<DetailScreen> {
  List<CommentItem> _comments = [];
  final _commentCtrl = TextEditingController();
  bool _loadingComments = true;

  @override
  void initState() {
    super.initState();
    _loadComments();
  }

  @override
  void dispose() {
    _commentCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadComments() async {
    try {
      final res = await widget.state.api.get('/publications/${widget.publication.slug}');
      final list = (res['comments'] as List?) ?? [];
      if (mounted) {
        setState(() {
          _comments = list.map((c) => CommentItem.fromJson(c)).toList();
          _loadingComments = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingComments = false);
    }
  }

  Future<void> _postComment() async {
    if (widget.state.user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select an Author account from the top bar first.')),
      );
      return;
    }
    final text = _commentCtrl.text.trim();
    if (text.isEmpty) return;
    await widget.state.api.post('/community/${widget.publication.id}/comments', {'body': text});
    _commentCtrl.clear();
    await _loadComments();
  }

  @override
  Widget build(BuildContext context) {
    final pub = widget.publication;
    return Scaffold(
      appBar: AppBar(
        title: Text(pub.kind == 'paper' ? 'Research Paper' : 'Technical Article'),
        actions: [
          IconButton(
            icon: Icon(pub.bookmarked ? Icons.bookmark : Icons.bookmark_border),
            onPressed: () async {
              if (widget.state.user == null) return;
              await widget.state.toggleBookmark(pub);
              if (mounted) setState(() {});
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Chip(label: Text('${pub.category} · ${pub.readingTimeMin} min read', style: const TextStyle(fontSize: 11))),
          const SizedBox(height: 8),
          Text(pub.title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          Text(pub.subtitle, style: const TextStyle(fontSize: 14, color: Colors.black54)),
          const SizedBox(height: 12),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              backgroundColor: const Color(0xFF1D4ED8),
              child: Text(pub.author.avatarInitials, style: const TextStyle(color: Colors.white, fontSize: 12)),
            ),
            title: Text(pub.author.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            subtitle: Text(pub.author.affiliation, style: const TextStyle(fontSize: 12)),
            trailing: FilledButton.tonalIcon(
              onPressed: () async {
                if (widget.state.user == null) return;
                await widget.state.toggleUpvote(pub);
                if (mounted) setState(() {});
              },
              icon: const Icon(Icons.arrow_upward, size: 16),
              label: Text('${pub.upvotesCount}'),
            ),
          ),
          if (pub.kind == 'paper' && pub.abstractText != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFEEF2FF),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFC7D2FE)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (pub.venue != null || pub.doiOrArxiv != null)
                    Text(
                      '${pub.venue ?? ''} · ${pub.doiOrArxiv ?? ''}',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF3730A3)),
                    ),
                  const SizedBox(height: 6),
                  const Text('ABSTRACT', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  Text(pub.abstractText!, style: const TextStyle(fontSize: 13, height: 1.5)),
                  if (pub.bibtex != null) ...[
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: () {
                        Clipboard.setData(ClipboardData(text: pub.bibtex!));
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('BibTeX citation copied!')),
                        );
                      },
                      icon: const Icon(Icons.copy, size: 14),
                      label: const Text('Copy BibTeX'),
                    ),
                  ],
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),
          Text(pub.contentMarkdown, style: const TextStyle(fontSize: 14, height: 1.65)),
          if (pub.references.isNotEmpty) ...[
            const SizedBox(height: 20),
            const Text('References', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            const SizedBox(height: 6),
            ...pub.references.map((r) => Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text('• $r', style: const TextStyle(fontSize: 12, color: Colors.black87)),
                )),
          ],
          const Divider(height: 32),
          Text('Peer Discussion (${_comments.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _commentCtrl,
                  decoration: const InputDecoration(
                    hintText: 'Add technical commentary...',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(onPressed: _postComment, child: const Text('Post')),
            ],
          ),
          const SizedBox(height: 12),
          if (_loadingComments)
            const Center(child: CircularProgressIndicator())
          else
            ..._comments.map((c) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    title: Text('${c.authorName} · ${c.authorAffiliation}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                    subtitle: Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(c.body, style: const TextStyle(fontSize: 13)),
                    ),
                  ),
                )),
        ],
      ),
    );
  }
}
