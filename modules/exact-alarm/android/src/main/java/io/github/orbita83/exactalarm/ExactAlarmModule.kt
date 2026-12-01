package io.github.orbita83.exactalarm

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Consulta e pede a permissão de alarmes exatos (ADR-0004). O `expo-notifications` já usa alarme exato
 * quando `canScheduleExactAlarms()` é verdadeiro, mas não expõe essa consulta nem a tela da permissão ao JS.
 */
class ExactAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("OrbityExactAlarm")

    // Abaixo do Android 12 todo alarme pode ser exato, sem permissão.
    Function("isPermissionRequired") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    }

    Function("canScheduleExactAlarms") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        return@Function true
      }
      val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      alarmManager.canScheduleExactAlarms()
    }

    // Abre "Alarmes e lembretes" já na página do app; o retorno é percebido quando o app volta ao primeiro plano.
    Function("openExactAlarmSettings") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        return@Function false
      }
      val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
        data = Uri.parse("package:${context.packageName}")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }
  }
}
