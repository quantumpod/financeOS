import { useAuth, useSignUp } from "@clerk/expo";
import { Link, type Href, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Field } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

export default function SignUpPage() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  async function submit() {
    const { error } = await signUp.password({ emailAddress: emailAddress.trim(), password });
    if (!error) await signUp.verifications.sendEmailCode();
  }

  async function verify() {
    await signUp.verifications.verifyEmailCode({ code });
    if (signUp.status !== "complete") return;
    await signUp.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (!session?.currentTask) router.replace(decorateUrl("/(tabs)") as Href);
      }
    });
  }

  if (isSignedIn || signUp.status === "complete") return null;
  const needsCode = signUp.status === "missing_requirements" && signUp.unverifiedFields.includes("email_address") && signUp.missingFields.length === 0;
  const busy = fetchStatus === "fetching";

  return (
    <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>FINANCEOS MOBILE</Text>
        <Text style={styles.title}>{needsCode ? "Check your inbox" : "Create your workspace."}</Text>
        <Text style={styles.subtitle}>{needsCode ? "Enter the verification code we sent you." : "One secure account for your complete financial picture."}</Text>
        <View style={styles.form}>
          {needsCode ? (
            <>
              <Field label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" />
              {errors.fields.code ? <Text style={styles.error}>{errors.fields.code.message}</Text> : null}
              <Button label={busy ? "Verifying…" : "Verify account"} onPress={verify} disabled={!code || busy} />
              <Button label="Send another code" onPress={() => signUp.verifications.sendEmailCode()} variant="secondary" disabled={busy} />
            </>
          ) : (
            <>
              <Field label="Email" value={emailAddress} onChangeText={setEmailAddress} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              {errors.fields.emailAddress ? <Text style={styles.error}>{errors.fields.emailAddress.message}</Text> : null}
              <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
              {errors.fields.password ? <Text style={styles.error}>{errors.fields.password.message}</Text> : null}
              <Button label={busy ? "Creating…" : "Create account"} onPress={submit} disabled={!emailAddress || !password || busy} />
              <View nativeID="clerk-captcha" />
            </>
          )}
        </View>
        {!needsCode ? <Text style={styles.footer}>Already registered? <Link href="/(auth)/sign-in" style={styles.link}>Sign in</Link></Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: { flexGrow: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.sm },
  eyebrow: { color: colors.primary, fontWeight: "800", letterSpacing: 2, fontSize: 11 },
  title: { color: colors.text, fontSize: 34, lineHeight: 39, fontWeight: "900" },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 23, marginBottom: spacing.lg },
  form: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  footer: { color: colors.muted, textAlign: "center", marginTop: spacing.md },
  link: { color: colors.primary, fontWeight: "800" }
});
