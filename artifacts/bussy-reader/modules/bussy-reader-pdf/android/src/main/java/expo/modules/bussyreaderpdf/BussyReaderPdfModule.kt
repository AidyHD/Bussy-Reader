package expo.modules.bussyreaderpdf

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.io.MemoryUsageSetting
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.max
import kotlin.math.min

private class PdfSession(
  val descriptor: ParcelFileDescriptor,
  val renderer: PdfRenderer,
  val textUri: Uri,
) {
  val lock = Any()
  var textDocument: PDDocument? = null

  fun close() {
    synchronized(lock) {
      try {
        textDocument?.close()
      } finally {
        try {
          renderer.close()
        } finally {
          descriptor.close()
        }
      }
    }
  }
}

class BussyReaderPdfModule : Module() {
  private val sessions = ConcurrentHashMap<String, PdfSession>()

  override fun definition() = ModuleDefinition {
    Name("BussyReaderPdf")

    OnCreate {
      PDFBoxResourceLoader.init(
        appContext.reactContext ?: throw IllegalStateException("The Android context is unavailable."),
      )
    }

    OnDestroy {
      sessions.values.forEach { session ->
        try {
          session.close()
        } catch (_: Exception) {
          // Native resources are best-effort during host teardown.
        }
      }
      sessions.clear()
    }

    AsyncFunction("open") { uriString: String ->
      val uri = parseUri(uriString)
      val descriptor = openDescriptor(uri)
      try {
        val renderer = PdfRenderer(descriptor)
        try {
          val id = UUID.randomUUID().toString()
          sessions[id] = PdfSession(descriptor, renderer, uri)
          mapOf("id" to id, "pageCount" to renderer.pageCount)
        } catch (error: Exception) {
          renderer.close()
          throw error
        }
      } catch (error: Exception) {
        descriptor.close()
        throw error
      }
    }

    AsyncFunction("renderPage") { sessionId: String, pageIndex: Int, maxWidth: Int, maxHeight: Int ->
      val session = sessions[sessionId] ?: throw IllegalArgumentException("The PDF session is no longer open.")
      synchronized(session.lock) {
        require(pageIndex in 0 until session.renderer.pageCount) { "PDF page $pageIndex is out of bounds." }
        val page = session.renderer.openPage(pageIndex)
        try {
          val width = max(1, maxWidth)
          val height = max(1, maxHeight)
          val scale = min(width.toFloat() / page.width, height.toFloat() / page.height).coerceAtMost(2.5f)
          val bitmapWidth = max(1, (page.width * scale).toInt())
          val bitmapHeight = max(1, (page.height * scale).toInt())
          val bitmap = Bitmap.createBitmap(bitmapWidth, bitmapHeight, Bitmap.Config.ARGB_8888)
          try {
            bitmap.eraseColor(Color.WHITE)
            page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            val output = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)
            return@AsyncFunction Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP)
          } finally {
            bitmap.recycle()
          }
        } finally {
          page.close()
        }
      }
    }

    AsyncFunction("getPageText") { sessionId: String, pageIndex: Int ->
      val session = sessions[sessionId] ?: throw IllegalArgumentException("The PDF session is no longer open.")
      synchronized(session.lock) {
        require(pageIndex in 0 until session.renderer.pageCount) { "PDF page $pageIndex is out of bounds." }
        val stripper = PDFTextStripper()
        stripper.startPage = pageIndex + 1
        stripper.endPage = pageIndex + 1
        val textDocument = session.textDocument ?: openInput(session.textUri).use { input ->
          PDDocument.load(input, MemoryUsageSetting.setupTempFileOnly())
        }.also { session.textDocument = it }
        stripper.getText(textDocument).trim()
      }
    }

    AsyncFunction("close") { sessionId: String ->
      sessions.remove(sessionId)?.close()
    }
  }

  private fun parseUri(uriString: String): Uri {
    val parsed = Uri.parse(uriString)
    return if (parsed.scheme.isNullOrEmpty()) Uri.fromFile(File(uriString)) else parsed
  }

  private fun openDescriptor(uri: Uri): ParcelFileDescriptor {
    val context = appContext.reactContext ?: throw IllegalStateException("The Android context is unavailable.")
    return when (uri.scheme?.lowercase()) {
      "content" -> context.contentResolver.openFileDescriptor(uri, "r")
        ?: throw IllegalArgumentException("The PDF URI could not be opened.")
      "file" -> ParcelFileDescriptor.open(
        File(uri.path ?: throw IllegalArgumentException("The PDF URI has no file path.")),
        ParcelFileDescriptor.MODE_READ_ONLY,
      )
      else -> throw IllegalArgumentException("Unsupported local PDF URI: $uri")
    }
  }

  private fun openInput(uri: Uri) =
    when (uri.scheme?.lowercase()) {
      "content" -> {
        val context = appContext.reactContext ?: throw IllegalStateException("The Android context is unavailable.")
        context.contentResolver.openInputStream(uri)
          ?: throw IllegalArgumentException("The PDF URI could not be read.")
      }
      "file" -> File(uri.path ?: throw IllegalArgumentException("The PDF URI has no file path.")).inputStream()
      else -> throw IllegalArgumentException("Unsupported local PDF URI: $uri")
    }
}