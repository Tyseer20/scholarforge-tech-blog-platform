import 'package:flutter/material.dart';
import '../state/app_state.dart';
import 'detail_screen.dart';

class FeedScreen extends StatefulWidget {
  final AppState state;
  const FeedScreen({super.key, required this.state});

  @override
  State<FeedScreen> createState() => _FeedScreenState();
}

class _FeedScreenState extends State<FeedScreen> {
  String _feed = 'trending';
  String _selectedTag = 'all';
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pubs = widget.state.publications;
    return RefreshIndicator(
      onRefresh: () => widget.state.loadPublications(feed: _feed, tag: _selectedTag, query: _searchCtrl.text),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Image.asset('assets/images/research-lab.jpg', height: 140, width: double.infinity, fit: BoxFit.cover),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _searchCtrl,
            onSubmitted: (v) => widget.state.loadPublications(feed: _feed, tag: _selectedTag, query: v),
            decoration: InputDecoration(
              hintText: 'Search articles, research papers, tags...',
              prefixIcon: const Icon(Icons.search),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: ['trending', 'latest', 'research', 'engineering'].map((f) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(f.toUpperCase(), style: const TextStyle(fontSize: 11)),
                    selected: _feed == f,
                    onSelected: (_) {
                      setState(() => _feed = f);
                      widget.state.loadPublications(feed: f, tag: _selectedTag, query: _searchCtrl.text);
                    },
                  ),
                );
              }).toList(),
            ),
          ),
          if (widget.state.tags.isNotEmpty) ...[
            const SizedBox(height: 8),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: ['all', ...widget.state.tags.take(6)].map((t) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: FilterChip(
                      label: Text(t == 'all' ? 'All Topics' : '#$t', style: const TextStyle(fontSize: 11)),
                      selected: _selectedTag == t,
                      onSelected: (_) {
                        setState(() => _selectedTag = t);
                        widget.state.loadPublications(feed: _feed, tag: t, query: _searchCtrl.text);
                      },
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
          const SizedBox(height: 12),
          if (widget.state.errorMessage != null)
            Card(
              color: Colors.amber.shade50,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text('API Notice: ${widget.state.errorMessage}'),
              ),
            ),
          ...pubs.map((p) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                child: InkWell(
                  borderRadius: BorderRadius.circular(16),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => DetailScreen(state: widget.state, publication: p)),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              '${p.author.name} · ${p.readingTimeMin}m read',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.black54),
                            ),
                            Chip(
                              label: Text(p.kind.toUpperCase(), style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(p.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 4),
                        Text(p.subtitle, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Colors.black87)),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('▲ ${p.upvotesCount} · 💬 ${p.commentsCount}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                            Row(
                              children: [
                                IconButton(
                                  icon: Icon(p.upvoted ? Icons.thumb_up : Icons.thumb_up_outlined, size: 18),
                                  onPressed: () {
                                    if (widget.state.user != null) widget.state.toggleUpvote(p);
                                  },
                                ),
                                IconButton(
                                  icon: Icon(p.bookmarked ? Icons.bookmark : Icons.bookmark_border, size: 18),
                                  onPressed: () {
                                    if (widget.state.user != null) widget.state.toggleBookmark(p);
                                  },
                                ),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              )),
        ],
      ),
    );
  }
}
