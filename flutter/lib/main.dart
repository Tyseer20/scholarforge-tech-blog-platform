import 'package:flutter/material.dart';
import 'screens/bookmarks_screen.dart';
import 'screens/community_screen.dart';
import 'screens/feed_screen.dart';
import 'screens/papers_screen.dart';
import 'state/app_state.dart';

void main() {
  runApp(const ScholarForgeApp());
}

class ScholarForgeApp extends StatelessWidget {
  const ScholarForgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ScholarForge',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF1D4ED8),
          surface: const Color(0xFFFAF9F6),
        ),
        useMaterial3: true,
        cardTheme: CardThemeData(
          elevation: 0,
          color: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
        ),
      ),
      home: const ScholarForgeShell(),
    );
  }
}

class ScholarForgeShell extends StatefulWidget {
  final AppState? injectedState;
  final bool autoLoad;
  const ScholarForgeShell({super.key, this.injectedState, this.autoLoad = true});

  @override
  State<ScholarForgeShell> createState() => _ScholarForgeShellState();
}

class _ScholarForgeShellState extends State<ScholarForgeShell> {
  late final AppState _state;
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    _state = widget.injectedState ?? AppState();
    _state.addListener(_onUpdate);
    if (widget.autoLoad) {
      _state.loadPublications();
    }
  }

  void _onUpdate() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _state.removeListener(_onUpdate);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      FeedScreen(state: _state),
      PapersScreen(state: _state),
      CommunityScreen(state: _state),
      BookmarksScreen(state: _state),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('ScholarForge', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          PopupMenuButton<String>(
            onSelected: (handle) => _state.switchDemoAuthor(handle),
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'yusuf_systems', child: Text('Dr. Yusuf Al-Khatib')),
              PopupMenuItem(value: 'claire_infra', child: Text('Claire Moreau')),
              PopupMenuItem(value: 'kenji_ml', child: Text('Prof. Kenji Sato')),
            ],
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Chip(
                avatar: const Icon(Icons.person_outline, size: 16),
                label: Text(_state.user?.name.split(' ').first ?? 'Author Login', style: const TextStyle(fontSize: 11)),
              ),
            ),
          ),
        ],
      ),
      body: _state.loading && _state.publications.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : pages[_tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (idx) => setState(() => _tab = idx),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.article_outlined), label: 'Feed'),
          NavigationDestination(icon: Icon(Icons.science_outlined), label: 'Papers'),
          NavigationDestination(icon: Icon(Icons.forum_outlined), label: 'Community'),
          NavigationDestination(icon: Icon(Icons.bookmark_outline), label: 'Bookmarks'),
        ],
      ),
    );
  }
}
