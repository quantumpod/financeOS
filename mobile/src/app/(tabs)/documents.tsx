import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Button, Card, ErrorCard, Screen, SectionTitle, commonStyles } from "@/components/ui";
import { useMobileApi } from "@/lib/api";
import { colors, radius, spacing } from "@/theme";

type SelectedAsset = ImagePicker.ImagePickerAsset;

export default function DocumentsPage() {
  const api = useMobileApi();
  const [asset, setAsset] = useState<SelectedAsset | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function select(source: "camera" | "library") {
    setError(null);
    const permission = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError(`Permission to use the ${source === "camera" ? "camera" : "photo library"} is required.`);
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, quality: 0.85 };
    const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled) {
      setAsset(result.assets[0]);
      setMessage(null);
    }
  }

  async function upload() {
    if (!asset) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("kind", "RECEIPT");
      form.append("file", { uri: asset.uri, name: asset.fileName ?? `receipt-${Date.now()}.jpg`, type: asset.mimeType ?? "image/jpeg" } as unknown as Blob);
      await api.request<{ documentId: string }>("/api/uploads", { method: "POST", body: form });
      setMessage("Document uploaded securely. It is ready for Document Intelligence on the web dashboard.");
      setAsset(null);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Screen title="Document scan" subtitle="Photograph receipts and financial paperwork, then send them to the same secure document vault.">
      {error ? <ErrorCard message={error} /> : null}
      {message ? <Card style={styles.success}><Text style={styles.successText}>{message}</Text></Card> : null}

      <Card>
        <Text style={styles.hero}>Turn paper into structured financial data.</Text>
        <Text style={commonStyles.muted}>Images are uploaded to the tenant-scoped Supabase bucket used by FinanceOS Document Intelligence.</Text>
        <View style={styles.actions}>
          <View style={styles.flex}><Button label="Open camera" onPress={() => select("camera")} /></View>
          <View style={styles.flex}><Button label="Photo library" onPress={() => select("library")} variant="secondary" /></View>
        </View>
      </Card>

      {asset ? (
        <>
          <SectionTitle>Preview</SectionTitle>
          <Card>
            <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="cover" />
            <Text style={commonStyles.muted}>{asset.fileName ?? "Captured receipt"}</Text>
            <Button label={uploading ? "Uploading…" : "Upload document"} onPress={upload} disabled={uploading} />
            <Button label="Discard" onPress={() => setAsset(null)} variant="secondary" disabled={uploading} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { color: colors.text, fontSize: 21, lineHeight: 28, fontWeight: "900" },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  preview: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  success: { borderColor: `${colors.success}66` },
  successText: { color: colors.success, lineHeight: 20 }
});
