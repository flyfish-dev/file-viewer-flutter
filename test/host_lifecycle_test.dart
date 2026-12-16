import 'package:file_viewer_flutter/file_viewer_flutter.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fakes.dart';

void main() {
  testWidgets('host isolates mounted views, recovers and trims idle sessions', (
    tester,
  ) async {
    final surfaces = <FakeSurface>[];
    final resources = FakeResourceHost();
    final runtime = FileViewerRuntime(
      resourceHost: resources,
      surfaceFactory: () {
        final surface = FakeSurface(id: surfaces.length);
        surfaces.add(surface);
        return surface;
      },
    );
    final events = <String>[];
    Future<void> show(int count, {String theme = 'system'}) async {
      await tester.pumpWidget(
        FileViewerHost(
          runtime: runtime,
          warmUpOnStart: false,
          child: Directionality(
            textDirection: TextDirection.ltr,
            child: Column(
              children: [
                for (int i = 0; i < count; i++)
                  Expanded(
                    child: FileViewer(
                      key: ValueKey(i),
                      source: FileViewerSource.asset('doc-$i.txt'),
                      theme: theme,
                      onEvent: (event) => events.add('$i/${event.type}'),
                    ),
                  ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    await show(2);
    expect(runtime.activeSessionCount, 2);
    expect(resources.sources, hasLength(2));
    expect(surfaces, hasLength(2));
    expect(events, containsAll(['0/documentReady', '1/documentReady']));

    await show(2, theme: 'dark');
    for (final surface in surfaces) {
      expect(surface.requests.map((m) => m['method']), [
        'warmUp',
        'load',
        'updateOptions',
      ]);
    }
    await show(1, theme: 'dark');
    expect(runtime.activeSessionCount, 1);
    tester.binding.handleMemoryPressure();
    await tester.pumpAndSettle();
    expect(surfaces.last.disposals, 1);
    expect(surfaces.first.disposals, 0);
    expect(resources.sources, hasLength(1));

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(
      surfaces.first.requests.map((m) => m['method']),
      containsAllInOrder(['pause', 'resume']),
    );

    surfaces.first.receive({'protocolVersion': 1, 'type': 'surfaceTerminated'});
    await tester.pumpAndSettle();
    expect(
      events,
      containsAllInOrder(['0/surfaceTerminated', '0/ready', '0/documentReady']),
    );
    expect(surfaces, hasLength(3));
    expect(surfaces.first.disposals, 1);
    expect(runtime.activeSessionCount, 1);
    expect(resources.sources, hasLength(1));
    expect(resources.sources.values.single.filename, 'doc-0.txt');

    await runtime.clearSessions();
    expect(resources.sources, isEmpty);
    await show(0);
    await runtime.shutdown();
    expect(surfaces.map((s) => s.disposals), [1, 1, 1]);
    expect(resources.disposed, isTrue);
  });
}
