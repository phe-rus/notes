package notables.pherus.org

import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    keepSplashUntilPageLoads()
  }

  /** The system splash stays up until the page has loaded, so there is no blank WebView between it and the first screen. */
  private fun keepSplashUntilPageLoads() {
    val content = findViewById<View>(android.R.id.content)
    val started = SystemClock.uptimeMillis()
    content.viewTreeObserver.addOnPreDrawListener(
      object : ViewTreeObserver.OnPreDrawListener {
        override fun onPreDraw(): Boolean {
          val web = findWebView(content)
          val ready = web != null && web.progress >= 100
          if (ready || SystemClock.uptimeMillis() - started > 3000) {
            content.viewTreeObserver.removeOnPreDrawListener(this)
            return true
          }
          content.postInvalidateDelayed(16)
          return false
        }
      }
    )
  }

  private fun findWebView(view: View): WebView? {
    if (view is WebView) return view
    if (view is ViewGroup) {
      for (i in 0 until view.childCount) findWebView(view.getChildAt(i))?.let { return it }
    }
    return null
  }
}
