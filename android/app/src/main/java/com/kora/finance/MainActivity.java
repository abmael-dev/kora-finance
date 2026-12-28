package com.kora.finance;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int LIGHT_BG = Color.parseColor("#FFFFFF");
    private static final int DARK_BG = Color.parseColor("#09090B");
    private static final int REQ_RECORD_AUDIO = 4001;

    private SpeechRecognizer speechRecognizer;
    private String pendingVoiceLang = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentView);
        }

        applySystemBarTheme(true);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();

            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setTheme(boolean isDark) {
                    runOnUiThread(() -> applySystemBarTheme(isDark));
                }
            }, "KoraSystemBars");

            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void start(String lang) {
                    runOnUiThread(() -> requestAndStartVoice(lang));
                }

                @JavascriptInterface
                public void stop() {
                    runOnUiThread(() -> stopNativeVoice());
                }
            }, "KoraVoice");
        }
    }

    private String sanitizeVoiceLang(String lang) {
        if ("en-US".equals(lang) || "es-ES".equals(lang) || "pt-BR".equals(lang)) {
            return lang;
        }
        return "pt-BR";
    }

    private void requestAndStartVoice(String lang) {
        String safeLang = sanitizeVoiceLang(lang);
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED) {
            pendingVoiceLang = safeLang;
            ActivityCompat.requestPermissions(
                this,
                new String[] { Manifest.permission.RECORD_AUDIO },
                REQ_RECORD_AUDIO
            );
            return;
        }
        startNativeVoice(safeLang);
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        @NonNull String[] permissions,
        @NonNull int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_RECORD_AUDIO) {
            String lang = pendingVoiceLang != null ? pendingVoiceLang : "pt-BR";
            pendingVoiceLang = null;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startNativeVoice(lang);
            } else {
                emitVoiceEvent("error", "not-allowed");
            }
        }
    }

    private void startNativeVoice(String lang) {
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            emitVoiceEvent("error", "unsupported");
            return;
        }

        destroySpeechRecognizer();
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {}

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float rmsdB) {}

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onError(int error) {
                String code;
                if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    code = "not-allowed";
                } else if (
                    error == SpeechRecognizer.ERROR_NO_MATCH
                    || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                ) {
                    code = "no-speech";
                } else if (error == SpeechRecognizer.ERROR_CLIENT) {
                    code = "aborted";
                } else {
                    code = "capture-error";
                }
                emitVoiceEvent("error", code);
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> matches = results != null
                    ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    : null;
                String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                emitVoiceEvent("result", text);
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                ArrayList<String> matches = partialResults != null
                    ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    : null;
                if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                    emitVoiceEvent("partial", matches.get(0));
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);

        try {
            speechRecognizer.startListening(intent);
        } catch (Exception e) {
            emitVoiceEvent("error", "start-error");
        }
    }

    private void stopNativeVoice() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.stopListening();
            } catch (Exception ignored) {}
        }
    }

    private void destroySpeechRecognizer() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
    }

    private void emitVoiceEvent(String type, String payload) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        String safeType = JSONObject.quote(type);
        String safePayload = JSONObject.quote(payload != null ? payload : "");
        String js = "window.__koraVoiceEvent && window.__koraVoiceEvent(" + safeType + "," + safePayload + ");";
        runOnUiThread(() -> {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    @Override
    public void onDestroy() {
        destroySpeechRecognizer();
        super.onDestroy();
    }

    private void applySystemBarTheme(boolean isDark) {
        int color = isDark ? DARK_BG : LIGHT_BG;
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(color);

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(color);
        }

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }
    }
}
