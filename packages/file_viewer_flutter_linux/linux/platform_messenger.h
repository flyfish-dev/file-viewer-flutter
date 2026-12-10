#pragma once

#include "platform_dispatch.h"
#include <flutter_linux/flutter_linux.h>
#include <string>

namespace file_viewer_flutter_linux {

// CEF values live only until their callback returns. Copy them into owned
// Flutter values before handing delivery to the platform thread.
template <class Value>
auto platformReply(FlMethodCall* method_call, FlValue* (*encode)(Value*)) {
  const auto platform = currentPlatformContext();
  const auto call = std::shared_ptr<FlMethodCall>(
      FL_METHOD_CALL(g_object_ref(method_call)), g_object_unref);
  return [platform, call, encode](int ret, Value* value) {
    const auto response = std::shared_ptr<FlValue>(
        value ? encode(value) : fl_value_new_null(), fl_value_unref);
    postToPlatform(platform, [call, response, ret]() {
      if (ret > 0) {
        fl_method_call_respond_success(call.get(), response.get(), nullptr);
      } else if (ret < 0) {
        fl_method_call_respond_error(call.get(), "error", "error",
                                     response.get(), nullptr);
      } else {
        fl_method_call_respond_not_implemented(call.get(), nullptr);
      }
    });
  };
}

template <class Value>
auto platformSender(FlMethodChannel* channel, FlValue* (*encode)(Value*)) {
  const auto platform = currentPlatformContext();
  const auto target = std::make_shared<WeakPlatformObject>(G_OBJECT(channel));
  return [platform, target, encode](std::string method, Value* value) {
    const auto args = std::shared_ptr<FlValue>(
        value ? encode(value) : fl_value_new_null(), fl_value_unref);
    postToPlatform(platform, [target, method = std::move(method), args]() {
      g_autoptr(GObject) channel_ref = target->acquire();
      if (channel_ref) {
        fl_method_channel_invoke_method(FL_METHOD_CHANNEL(channel_ref),
                                        method.c_str(), args.get(),
                                        nullptr, nullptr, nullptr);
      }
    });
  };
}
}  // namespace file_viewer_flutter_linux
