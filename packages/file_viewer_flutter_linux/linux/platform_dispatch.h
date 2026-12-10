#pragma once

#include <glib-object.h>
#include <functional>
#include <memory>
#include <utility>

namespace file_viewer_flutter_linux {

// Capture on Flutter's GTK platform thread. A CEF callback must not use
// g_main_context_invoke(): it may execute inline if its caller can acquire the
// context. An explicitly attached source runs only in the GTK event loop.
using PlatformContext = std::shared_ptr<GMainContext>;

inline PlatformContext currentPlatformContext() {
  return {g_main_context_ref_thread_default(), g_main_context_unref};
}

inline void postToPlatform(const PlatformContext& context,
                           std::function<void()> callback) {
  GSource* source = g_idle_source_new();
  g_source_set_priority(source, G_PRIORITY_DEFAULT);
  g_source_set_callback(
      source, [](gpointer data) -> gboolean {
        (*static_cast<std::function<void()>*>(data))();
        return G_SOURCE_REMOVE;
      }, new std::function<void()>(std::move(callback)),
      [](gpointer data) { delete static_cast<std::function<void()>*>(data); });
  g_source_attach(source, context.get());
  g_source_unref(source);
}

// Do not create a cycle from the channel's registered plugin back to the
// channel. Pending CEF events become no-ops after the channel is disposed.
class WeakPlatformObject {
 public:
  explicit WeakPlatformObject(GObject* object) { g_weak_ref_init(&ref_, object); }
  ~WeakPlatformObject() { g_weak_ref_clear(&ref_); }
  WeakPlatformObject(const WeakPlatformObject&) = delete;
  WeakPlatformObject& operator=(const WeakPlatformObject&) = delete;
  GObject* acquire() { return G_OBJECT(g_weak_ref_get(&ref_)); }

 private:
  GWeakRef ref_;
};
}  // namespace file_viewer_flutter_linux
