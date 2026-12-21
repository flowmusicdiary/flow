import SwiftUI
import WidgetKit

// Debe coincidir con el App Group de app.json y con src/widget/update.ios.ts
let appGroup = "group.io.github.flowmusicdiary.flow"

struct FlowEntry: TimelineEntry {
  let date: Date
  let todayLabel: String
  let today: String
  let streakLabel: String
  let streak: String
  let goalRatio: Double?
}

/// Lee lo que guardó la app. Si los datos son de otro día, hoy se muestra a cero.
func loadEntry(now: Date = Date()) -> FlowEntry {
  let d = UserDefaults(suiteName: appGroup)
  let fmt = DateFormatter()
  fmt.dateFormat = "yyyy-MM-dd"
  let sameDay = d?.string(forKey: "day") == fmt.string(from: now)
  let ratio = d?.object(forKey: "goalRatio") as? Double
  return FlowEntry(
    date: now,
    todayLabel: d?.string(forKey: "todayLabel") ?? "Today",
    today: sameDay ? (d?.string(forKey: "today") ?? "0 min") : "0 min",
    streakLabel: d?.string(forKey: "streakLabel") ?? "Current streak",
    streak: d?.string(forKey: "streak") ?? "0",
    goalRatio: ratio == nil ? nil : (sameDay ? ratio : 0)
  )
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> FlowEntry {
    FlowEntry(date: Date(), todayLabel: "Today", today: "45 min", streakLabel: "Current streak", streak: "6 days", goalRatio: 0.65)
  }
  func getSnapshot(in context: Context, completion: @escaping (FlowEntry) -> Void) {
    completion(context.isPreview ? placeholder(in: context) : loadEntry())
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<FlowEntry>) -> Void) {
    // Se vuelve a pintar justo después de medianoche para poner «hoy» a cero.
    let tomorrow = Calendar.current.startOfDay(for: Date().addingTimeInterval(86400)).addingTimeInterval(60)
    completion(Timeline(entries: [loadEntry()], policy: .after(tomorrow)))
  }
}

struct FlowWidgetView: View {
  let entry: FlowEntry
  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack {
        Text(entry.todayLabel).font(.footnote).foregroundStyle(Color("muted"))
        Spacer()
        Text("Flow").font(.footnote.weight(.semibold)).foregroundStyle(Color("accent"))
      }
      Spacer(minLength: 0)
      Text(entry.today).font(.system(size: 30, weight: .semibold)).foregroundStyle(Color("ink"))
        .minimumScaleFactor(0.6).lineLimit(1)
      if let r = entry.goalRatio {
        GeometryReader { g in
          ZStack(alignment: .leading) {
            Capsule().fill(Color("line"))
            Capsule().fill(Color("accent")).frame(width: max(6, g.size.width * min(1, r)))
          }
        }.frame(height: 6)
      }
      Text("\(entry.streakLabel): \(entry.streak)").font(.footnote).foregroundStyle(Color("muted"))
        .lineLimit(1).minimumScaleFactor(0.7)
    }
    .containerBackground(Color("background"), for: .widget)
  }
}

@main
struct FlowWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "FlowWidget", provider: Provider()) { entry in
      FlowWidgetView(entry: entry)
    }
    .configurationDisplayName("Flow")
    .description("Practice today, streak and goal")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}
