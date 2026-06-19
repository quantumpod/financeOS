import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import { LoadingView } from "@/components/ui";

export default function EntryPage() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <LoadingView />;
  return <Redirect href={isSignedIn ? "/(tabs)" : "/(auth)/sign-in"} />;
}
