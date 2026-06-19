import { askAdvisor, getAdvisorData, updateRecommendationStatus } from "@/actions/advisor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function AdvisorPage() {
  const conversations = await getAdvisorData();
  const openAIConfigured = Boolean(process.env.OPENAI_API_KEY);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-normal">AI Financial Advisor</h2>
        <p className="mt-2 text-sm text-muted-foreground">Ask debt, cash flow, savings, affordability, and financial freedom questions against your actual workspace data.</p>
      </div>

      {!openAIConfigured ? <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">Add `OPENAI_API_KEY` to enable advisor responses. Existing conversation history remains available.</div> : null}

      <section className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Ask FinanceOS AI</CardTitle>
            <CardDescription>Responses are stored with recommendations and linked to this organization.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={askAdvisor} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="question">Question</Label>
                <Textarea id="question" name="question" required placeholder="What debt should I pay first?" />
              </div>
              <Button type="submit" disabled={!openAIConfigured}>Ask advisor</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Conversation history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {conversations.length ? conversations.map((conversation) => (
              <div key={conversation.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{conversation.title}</p>
                  <Badge tone="info">{conversation.messages.length} messages</Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {conversation.messages.slice(-4).map((message) => (
                    <div key={message.id} className="rounded-md bg-muted/60 p-3">
                      <p className="text-xs font-medium text-muted-foreground">{message.role.toLowerCase()}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm">{message.content}</p>
                    </div>
                  ))}
                </div>
                {conversation.recommendations.length ? (
                  <div className="mt-4 grid gap-3 border-t pt-4">
                    {conversation.recommendations.slice(-3).map((recommendation) => (
                      <div key={recommendation.id} className="rounded-md border p-3">
                        <div className="flex items-start justify-between gap-3"><p className="font-medium">{recommendation.title}</p><Badge tone={recommendation.status === "COMPLETED" ? "success" : recommendation.status === "DISMISSED" ? "warning" : "info"}>{recommendation.status}</Badge></div>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{recommendation.body}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <form action={updateRecommendationStatus}><input type="hidden" name="id" value={recommendation.id} /><input type="hidden" name="status" value="ACCEPTED" /><Button type="submit" variant="outline" size="sm">Accept</Button></form>
                          <form action={updateRecommendationStatus}><input type="hidden" name="id" value={recommendation.id} /><input type="hidden" name="status" value="COMPLETED" /><Button type="submit" variant="outline" size="sm">Complete</Button></form>
                          <form action={updateRecommendationStatus}><input type="hidden" name="id" value={recommendation.id} /><input type="hidden" name="status" value="DISMISSED" /><Button type="submit" variant="ghost" size="sm">Dismiss</Button></form>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
                <form action={askAdvisor} className="mt-4 grid gap-3 border-t pt-4">
                  <input type="hidden" name="conversationId" value={conversation.id} />
                  <Label htmlFor={`followup-${conversation.id}`}>Continue conversation</Label>
                  <Textarea id={`followup-${conversation.id}`} name="question" required placeholder="Ask a follow-up using the latest financial data." />
                  <Button type="submit" variant="outline" size="sm" disabled={!openAIConfigured}>Send follow-up</Button>
                </form>
              </div>
            )) : <EmptyState title="No advisor history" body="Ask a question to generate your first stored recommendation." />}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
