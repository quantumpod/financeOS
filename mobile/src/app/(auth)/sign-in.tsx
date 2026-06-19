import { useSignIn } from "@clerk/expo";
import { Link, type Href, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Field } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

export default function SignInPage() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function finalize() {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          setMessage("Your account needs one more step in Clerk before it can open FinanceOS.");
          return;
        }
        router.replace(decorateUrl("/(tabs)") as Href);
      }
    });
  }

  async function submit() {
    setMessage(null);
    const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
    if (error) return;
    if (signIn.status === "complete") return finalize();
    if (signIn.status === "needs_client_trust") {
      const emailFactor = signIn.supportedSecondFactors.find((factor) => factor.strategy === "email_code");
      if (emailFactor) await signIn.mfa.sendEmailCode();
      return;
    }
    setMessage("This sign-in method needs another verification step.");
  }

  async function verify() {
    setMessage(null);
    await signIn.mfa.verifyEmailCode({ code });
    if (signIn.status === "complete") await finalize();
  }

  const busy = fetchStatus === "fetching";
  const needsCode = signIn.status === "needs_client_trust";

  return (
    <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <View style={styles.logo}><Text style={styles.logoText}>F</Text></View>
        <Text style={styles.eyebrow}>FINANCEOS MOBILE</Text>
        <Text style={styles.title}>{needsCode ? "Verify your device" : "Your money, in focus."}</Text>
        <Text style={styles.subtitle}>{needsCode ? "Enter the security code Clerk sent to your email." : "Sign in to your secure financial workspace."}</Text>

        <View style={styles.form}>
          {needsCode ? (
            <>
              <Field label="Security code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" />
              {errors.fields.code ? <Text style={styles.error}>{errors.fields.code.message}</Text> : null}
              <Button label={busy ? "Verifying…" : "Verify"} onPress={verify} disabled={!code || busy} />
              <Button label="Start over" onPress={() => signIn.reset()} variant="secondary" disabled={busy} />
            </>
          ) : (
            <>
              <Field label="Email" value={emailAddress} onChangeText={setEmailAddress} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              {errors.fields.identifier ? <Text style={styles.error}>{errors.fields.identifier.message}</Text> : null}
              <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
              {errors.fields.password ? <Text style={styles.error}>{errors.fields.password.message}</Text> : null}
              <Button label={busy ? "Signing in…" : "Sign in"} onPress={submit} disabled={!emailAddress || !password || busy} />
            </>
          )}
          {message ? <Text style={styles.error}>{message}</Text> : null}
        </View>

        {!needsCode ? <Text style={styles.footer}>New to FinanceOS? <Link href="/(auth)/sign-up" style={styles.link}>Create an account</Link></Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: { flexGrow: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.sm },
  logo: { width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  logoText: { color: colors.background, fontSize: 28, fontWeight: "900" },
  eyebrow: { color: colors.primary, fontWeight: "800", letterSpacing: 2, fontSize: 11 },
  title: { color: colors.text, fontSize: 36, lineHeight: 40, fontWeight: "900" },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 23, marginBottom: spacing.lg },
  form: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  footer: { color: colors.muted, textAlign: "center", marginTop: spacing.md },
  link: { color: colors.primary, fontWeight: "800" }
});
