import type { PropsWithChildren, ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type RefreshControlProps, type TextInputProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, radius, spacing } from "@/theme";

export function Screen({ children, title, subtitle, action, refreshControl }: PropsWithChildren<{ title: string; subtitle?: string; action?: ReactNode; refreshControl?: React.ReactElement<RefreshControlProps> }>) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.screen} refreshControl={refreshControl} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>FINANCEOS</Text>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {action}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: object }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Metric({ label, value, accent = colors.primary }: { label: string; value: string; accent?: string }) {
  return (
    <Card style={styles.metric}>
      <View style={[styles.metricDot, { backgroundColor: accent }]} />
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </Card>
  );
}

export function Pill({ children, tone = "neutral" }: PropsWithChildren<{ tone?: "neutral" | "success" | "warning" | "danger" }>) {
  const palette = { neutral: colors.info, success: colors.success, warning: colors.warning, danger: colors.danger };
  return <Text style={[styles.pill, { color: palette[tone], borderColor: `${palette[tone]}55` }]}>{children}</Text>;
}

export function Button({ label, onPress, disabled, variant = "primary" }: { label: string; onPress: () => void; disabled?: boolean; variant?: "primary" | "secondary" | "danger" }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.button, variant === "secondary" && styles.secondaryButton, variant === "danger" && styles.dangerButton, (pressed || disabled) && styles.buttonPressed]}>
      <Text style={[styles.buttonText, variant === "secondary" && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, props.style]} />
    </View>
  );
}

export function LoadingView() {
  return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.muted}>Loading your finances…</Text></View>;
}

export function ErrorCard({ message }: { message: string }) {
  return <Card style={styles.errorCard}><Text style={styles.errorText}>{message}</Text></Card>;
}

export function Empty({ children }: PropsWithChildren) {
  return <Card><Text style={styles.muted}>{children}</Text></Card>;
}

export const commonStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  stack: { gap: spacing.md },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13 },
  money: { color: colors.text, fontSize: 18, fontWeight: "700" },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm }
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: { padding: spacing.md, paddingBottom: 120, gap: spacing.md },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.md, marginBottom: spacing.sm },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.primary, fontWeight: "800", letterSpacing: 2, fontSize: 11 },
  title: { color: colors.text, fontWeight: "800", fontSize: 30, marginTop: 2 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "700", marginTop: spacing.sm },
  metric: { minWidth: 150, flex: 1 },
  metricDot: { width: 8, height: 8, borderRadius: 8 },
  metricLabel: { color: colors.muted, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.7 },
  metricValue: { color: colors.text, fontSize: 23, fontWeight: "800" },
  pill: { borderWidth: 1, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 9, fontSize: 11, fontWeight: "700", overflow: "hidden", alignSelf: "flex-start" },
  button: { backgroundColor: colors.primaryDark, borderRadius: radius.sm, minHeight: 46, paddingHorizontal: spacing.md, justifyContent: "center", alignItems: "center" },
  secondaryButton: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  dangerButton: { backgroundColor: "#9F1239" },
  buttonPressed: { opacity: 0.55 },
  buttonText: { color: colors.white, fontWeight: "800", fontSize: 14 },
  secondaryButtonText: { color: colors.text },
  fieldWrap: { gap: spacing.xs },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  input: { backgroundColor: colors.surfaceRaised, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: radius.sm, minHeight: 48, paddingHorizontal: 13, fontSize: 16 },
  center: { minHeight: 260, justifyContent: "center", alignItems: "center", gap: spacing.md },
  muted: { color: colors.muted, lineHeight: 20 },
  errorCard: { borderColor: `${colors.danger}66`, backgroundColor: "#2B1320" },
  errorText: { color: colors.danger, lineHeight: 20 }
});
