import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { LoadingView } from "@/components/ui";
import { colors } from "@/theme";

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: "grid-outline",
  expenses: "receipt-outline",
  debt: "card-outline",
  banking: "wallet-outline",
  freedom: "trending-up-outline",
  documents: "scan-outline"
};

export default function TabsLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <LoadingView />;
  if (!isSignedIn) return <Redirect href="/(auth)/sign-in" />;

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 82, paddingTop: 8, paddingBottom: 12 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700" },
        tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name] ?? "ellipse-outline"} color={color} size={size} />
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="expenses" options={{ title: "Spend" }} />
      <Tabs.Screen name="debt" options={{ title: "Debt" }} />
      <Tabs.Screen name="banking" options={{ title: "Bank" }} />
      <Tabs.Screen name="freedom" options={{ title: "Freedom" }} />
      <Tabs.Screen name="documents" options={{ title: "Scan" }} />
    </Tabs>
  );
}
