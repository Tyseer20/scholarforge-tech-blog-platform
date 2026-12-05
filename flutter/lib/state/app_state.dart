import 'package:flutter/foundation.dart';
import '../models/models.dart';
import '../services/api_service.dart';

class AppState extends ChangeNotifier {
  final ApiService api = ApiService();

  AuthorProfile? user;
  List<PublicationItem> publications = [];
  List<String> tags = [];
  bool loading = false;
  String? errorMessage;

  Future<void> loadPublications({String feed = 'trending', String tag = 'all', String query = ''}) async {
    loading = true;
    errorMessage = null;
    notifyListeners();
    try {
      final params = <String, String>{'feed': feed};
      if (tag != 'all') params['tag'] = tag;
      if (query.trim().isNotEmpty) params['q'] = query.trim();

      final results = await Future.wait([
        api.get('/publications', query: params),
        api.get('/publications/tags'),
      ]);
      publications = ((results[0]['publications'] as List?) ?? []).map((e) => PublicationItem.fromJson(e)).toList();
      tags = ((results[1]['tags'] as List?) ?? []).map((t) => t['name'].toString()).toList();
    } catch (e) {
      errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> switchDemoAuthor(String handle) async {
    final res = await api.post('/auth/demo-switch', {'handle': handle});
    api.token = res['token'] as String?;
    user = AuthorProfile.fromJson(res['user'] as Map<String, dynamic>);
    await loadPublications();
  }

  Future<void> toggleUpvote(PublicationItem pub) async {
    final res = await api.post('/community/${pub.id}/upvote', {});
    pub.upvoted = res['upvoted'] == true;
    pub.upvotesCount = (res['upvotesCount'] as num?)?.toInt() ?? pub.upvotesCount;
    notifyListeners();
  }

  Future<void> toggleBookmark(PublicationItem pub) async {
    final res = await api.post('/community/${pub.id}/bookmark', {});
    pub.bookmarked = res['bookmarked'] == true;
    notifyListeners();
  }
}
