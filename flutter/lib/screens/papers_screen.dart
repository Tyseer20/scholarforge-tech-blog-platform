import 'package:flutter/material.dart';
import '../state/app_state.dart';
import 'detail_screen.dart';

class PapersScreen extends StatelessWidget {
  final AppState state;
  const PapersScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final papers = state.publications.where((p) => p.kind == 'paper').toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: Image.asset('assets/images/systems-architecture.jpg', height: 130, width: double.infinity, fit: BoxFit.cover),
        ),
        const SizedBox(height: 12),
        const Text('Research Papers & Preprints', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        ...papers.map((p) => Card(
              margin: const EdgeInsets.only(bottom: 12),
              child: ListTile(
                contentPadding: const EdgeInsets.all(14),
                title: Text(p.title, style: const TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text('${p.venue ?? 'Preprint'} · ${p.doiOrArxiv ?? ''}\n${p.abstractText ?? p.subtitle}',
                      maxLines: 4, overflow: TextOverflow.ellipsis),
                ),
                isThreeLine: true,
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DetailScreen(state: state, publication: p)),
                ),
              ),
            )),
      ],
    );
  }
}
