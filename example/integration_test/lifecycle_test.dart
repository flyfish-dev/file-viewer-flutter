import 'dart:async';

import 'package:file_viewer_flutter/file_viewer_flutter.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized()
    ..framePolicy = LiveTestWidgetsFlutterBindingFramePolicy.fullyLive;
  testWidgets('retained documents, concurrent previews and account changes', (
    tester,
  ) async {
    final runtime = FileViewerRuntime();
    final visible = ValueNotifier<int>(0);
    final theme = ValueNotifier('light');
    final controllers = [FileViewerController(), FileViewerController()];
    final ready = [0, 0], loads = [0, 0];
    final errors = <Object>[];
    final frames = <int>[];
    void track(List<FrameTiming> timings) {
      frames.addAll(timings.map((t) => t.totalSpan.inMicroseconds));
    }

    SchedulerBinding.instance.addTimingsCallback(track);
    addTearDown(() => SchedulerBinding.instance.removeTimingsCallback(track));
    const docs = [
      FileViewerSource.asset('assets/sample.pdf'),
      FileViewerSource.asset('assets/presentation-tour.pptx'),
    ];
    final waits = <int>[];
    Stopwatch? opened;
    await tester.pumpWidget(
      FileViewerHost(
        runtime: runtime,
        warmUpOnStart: false,
        child: MaterialApp(
          home: Scaffold(
            body: ListenableBuilder(
              listenable: Listenable.merge([visible, theme]),
              builder: (_, _) => Column(
                children: [
                  for (int i = 0; i < visible.value; i++)
                    Expanded(
                      child: FileViewer(
                        key: ValueKey(i),
                        controller: controllers[i],
                        theme: theme.value,
                        source: docs[i],
                        onError: errors.add,
                        onEvent: (event) {
                          if (event.type == 'load-start') loads[i]++;
                          if (event.type == 'documentReady') {
                            ready[i]++;
                            if (i == 0 && opened != null) {
                              waits.add(opened!.elapsedMicroseconds);
                              opened = null;
                            }
                          }
                        },
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    Future<void> waitFor(FutureOr<bool> Function() done) async {
      final timeout = Stopwatch()..start();
      while (!await done()) {
        if (errors.isNotEmpty) fail('Preview failed: ${errors.first}');
        if (timeout.elapsed > const Duration(seconds: 45)) {
          fail('Timed out: $ready / $loads');
        }
        await tester.pump(const Duration(milliseconds: 20));
      }
      expect(errors, isEmpty);
    }

    Future<void> hide() async {
      visible.value = 0;
      await tester.pump();
      await tester.pump();
      await waitFor(() => runtime.activeSessionCount == 0);
    }

    Future<void> show() async {
      final target = ready.first + 1;
      visible.value = 1;
      await waitFor(() => ready.first >= target);
      expect(controllers.first.isAttached, isTrue);
    }

    await show();
    expect(loads, [1, 0]);
    final mobile =
        !kIsWeb &&
        (defaultTargetPlatform == TargetPlatform.iOS ||
            defaultTargetPlatform == TargetPlatform.android);
    Future<bool> navigationVisible() async {
      final state = await controllers.first.getViewState() as Map;
      return (state['navigation'] as Map)['visible'] as bool;
    }

    // PDF page initialization can continue after the load command completes.
    // Wait until the real viewer accepts interactions before testing the panel.
    Future<void> waitForPdf() => waitFor(() async {
      final state = await controllers.first.getViewState() as Map;
      return (state['zoom'] as Map?)?['canZoomIn'] == true;
    });

    if (mobile) {
      await waitForPdf();
      expect(await navigationVisible(), isFalse);
      await controllers.first.applyViewState({
        'navigation': {'visible': true},
      });
      expect(await navigationVisible(), isTrue);
    }
    for (var n = 0; n < 30; n++) {
      await hide();
      opened = Stopwatch()..start();
      await show();
    }
    expect(waits.length, 30);
    expect(loads, [1, 0], reason: 'The retained PDF must not be parsed again');
    if (mobile) {
      expect(await navigationVisible(), isTrue);
      await controllers.first.applyViewState({
        'navigation': {'visible': false},
      });
      expect(await navigationVisible(), isFalse);
    }
    visible.value = 2;
    await waitFor(() => ready.last == 1);
    expect(runtime.activeSessionCount, 2);
    expect(loads, [1, 1]);
    await controllers.last.applyViewState({'page': 2});
    expect((await controllers.last.getViewState() as Map)['page'], 2);
    final before = [...ready];
    final beforeTheme = [...loads];
    theme.value = 'dark';
    await waitFor(() => ready.first > before.first && ready.last > before.last);
    // Theme affects renderer colors. The browser controller intentionally
    // redraws both documents once, on the same two attached surfaces.
    expect(loads, [for (final n in beforeTheme) n + 1]);
    expect(runtime.activeSessionCount, 2);
    expect((await controllers.last.getViewState() as Map)['page'], 2);
    final afterTheme = loads.first;
    // These are explicit framework signals, not simulated OS process kills.
    binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    for (final c in controllers) {
      expect((await c.probeRuntime())['wasmResult'], 42);
    }
    await runtime.clearSessions();
    await hide();
    await show();
    expect(
      loads.first,
      afterTheme + 1,
      reason: 'Account reset must revoke the previous document',
    );
    await hide();
    binding.handleMemoryPressure();
    await tester.pump();
    await show();
    expect(
      loads.first,
      afterTheme + 2,
      reason: 'Memory pressure must discard the idle view',
    );
    expect((await controllers.first.probeRuntime())['wasmResult'], 42);
    await hide();
    await runtime.trimMemory();
    final beforePreload = loads.first;
    await runtime.preload(docs.first, theme: theme.value);
    await show();
    if (mobile) {
      await waitForPdf();
      expect(await navigationVisible(), isFalse);
    }
    expect(
      loads.first,
      beforePreload,
      reason: 'Attaching a preloaded PDF must not trigger any fresh load',
    );
    await hide();
    await tester.pumpWidget(const SizedBox.shrink());
    await runtime.shutdown();
    for (final c in controllers) {
      c.dispose();
    }
    visible.dispose();
    theme.dispose();
    expect(errors, isEmpty);
    final ordered = [...waits]..sort();
    binding.reportData = {
      'completed': true,
      'platform': defaultTargetPlatform.name,
      'mode': kProfileMode
          ? 'profile'
          : kReleaseMode
          ? 'release'
          : 'debug',
      'documents': ['sample.pdf', 'presentation-tour.pptx'],
      'loadStarts': loads,
      'documentReady': ready,
      'reopenToDocumentReadyUs': waits,
      'p50Us': ordered[14],
      'p95Us': ordered[28],
      'flutterFrameCount': frames.length,
      'framesAbove16ms': frames.where((t) => t > 16667).length,
    };
  }, timeout: const Timeout(Duration(minutes: 3)));
}
