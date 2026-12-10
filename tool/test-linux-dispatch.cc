// Headless regression: CEF may own an idle thread-default context when it
// sends an event. Delivery must still wait for the GTK platform loop.
#include "../packages/file_viewer_flutter_linux/linux/platform_dispatch.h"
#include <cassert>
#include <thread>

int main() {
  using namespace file_viewer_flutter_linux;
  auto* raw = g_main_context_new();
  g_main_context_push_thread_default(raw);
  auto platform = currentPlatformContext();
  g_main_context_pop_thread_default(raw);
  g_main_context_unref(raw);

  const auto owner = std::this_thread::get_id();
  int received = 0;
  GObject* object = G_OBJECT(g_object_new(G_TYPE_OBJECT, nullptr));
  auto target = std::make_shared<WeakPlatformObject>(object);
  std::thread worker([&]() {
    assert(g_main_context_acquire(platform.get()));
    for (int i = 0; i < 32; ++i) {
      postToPlatform(platform, [&, i, target]() {
        assert(std::this_thread::get_id() == owner);
        assert(target->acquire() == nullptr);
        assert(received++ == i);
      });
    }
    g_main_context_release(platform.get());
  });
  worker.join();
  assert(received == 0);
  g_object_unref(object);  // Flutter channel detached while events were queued.
  while (g_main_context_iteration(platform.get(), false)) {}
  assert(received == 32);
}
