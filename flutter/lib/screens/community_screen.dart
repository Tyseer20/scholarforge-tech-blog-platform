import 'package:flutter/material.dart';
import '../state/app_state.dart';
import 'detail_screen.dart';

class CommunityScreen extends StatefulWidget {
  final AppState state;
  const CommunityScreen({super.key, required this.state});

  @override
  State<CommunityScreen> createState() => _CommunityScreenState();
}

class _CommunityScreenState extends State<CommunityScreen> {
  Future<void> _publishDialog() async {
    if (widget.state.user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select an Author account from the top bar first.')),
      );
      return;
    }
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    String kind = 'article';

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('Publish to ScholarForge'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<String>(
                initialValue: kind,
                items: const [
                  DropdownMenuItem(value: 'article', child: Text('Technical Article')),
                  DropdownMenuItem(value: 'paper', child: Text('Research Paper')),
                  DropdownMenuItem(value: 'discussion', child: Text('Community Thread')),
                ],
                onChanged: (v) => setModalState(() => kind = v ?? 'article'),
                decoration: const InputDecoration(labelText: 'Format'),
              ),
              const SizedBox(height: 8),
              TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Title')),
              const SizedBox(height: 8),
              TextField(controller: bodyCtrl, maxLines: 4, decoration: const InputDecoration(labelText: 'Markdown Content')),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Publish')),
          ],
        ),
      ),
    );

    if (ok == true && titleCtrl.text.trim().isNotEmpty && bodyCtrl.text.trim().isNotEmpty) {
      await widget.state.api.post('/publications', {
        'kind': kind,
        'title': titleCtrl.text.trim(),
        'contentMarkdown': bodyCtrl.text.trim(),
        'tags': 'Systems, Community',
      });
      await widget.state.loadPublications();
    }
  }

  @override
  Widget build(BuildContext context) {
    final discussions = widget.state.publications.where((p) => p.kind == 'discussion').toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Image.asset('assets/images/tech-community.jpg', height: 130, width: double.infinity, fit: BoxFit.cover),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('Tech Discussions & Topics', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            FilledButton.icon(onPressed: _publishDialog, icon: const Icon(Icons.edit, size: 16), label: const Text('Write')),
          ],
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: widget.state.tags.map((t) => Chip(label: Text('#$t', style: const TextStyle(fontSize: 11)))).toList(),
        ),
        const SizedBox(height: 12),
        ...discussions.map((d) => Card(
              child: ListTile(
                title: Text(d.title, style: const TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('${d.author.name} · ${d.commentsCount} replies · ${d.upvotesCount} upvotes'),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DetailScreen(state: widget.state, publication: d)),
                ),
              ),
            )),
      ],
    );
  }
}
