import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Bookmark, ExternalLink, Info } from "lucide-react";
import { SiteHeader } from "@/components/brand/site-header";
import { Logo } from "@/components/brand/logo";
import { Eyebrow } from "@/components/brand/eyebrow";
import { Section, SectionHeading } from "@/components/brand/section";
import { UrlStartForm } from "@/components/brand/url-start-form";
import { ExpirationPill, NotConfirmed, VerificationPill } from "@/components/brand/status-pill";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ToastDemo } from "./toast-demo";

export const metadata: Metadata = { title: "UI kit", robots: { index: false } };

const swatches = [
  ["navy", "bg-navy"], ["navy-deep", "bg-navy-deep"], ["green", "bg-green"], ["green-ink", "bg-green-ink"],
  ["background", "bg-background"], ["card", "bg-card"], ["muted", "bg-muted"], ["secondary", "bg-secondary"],
  ["accent", "bg-accent"], ["border", "bg-border"], ["success-soft", "bg-success-soft"], ["warning-soft", "bg-warning-soft"],
  ["info-soft", "bg-info-soft"], ["critical-soft", "bg-critical-soft"],
] as const;

/** Design-system showcase (M2). Development only. */
export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="dark min-h-screen bg-background">
      <SiteHeader />

      <main id="main">
        {/* Hero pattern: dark canvas */}
        <Section tone="dark" innerClassName="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="animate-rise">
            <Eyebrow>Design system · M2</Eyebrow>
            <h1 className="mt-4 text-display font-semibold">Find verified funding your startup can win.</h1>
            <p className="mt-5 max-w-xl text-lead text-muted-foreground">
              Hero pattern: display heading, lead, and the pill website form. Ghana first, global-ready.
            </p>
            <UrlStartForm className="mt-8" />
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <a href="#" className="underline underline-offset-4 hover:text-primary">No website yet? Start with your idea</a>
              <a href="#" className="underline underline-offset-4 hover:text-primary">I don&apos;t know where to start</a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[["Grants", "1,240"], ["Accelerators", "860"], ["Competitions", "410"], ["Investors", "2,300"]].map(([k, v]) => (
              <div key={k} className="rounded-3xl border border-border bg-card p-5">
                <p className="text-stat font-semibold tabular">{v}</p>
                <p className="mt-2 text-sm text-muted-foreground">{k} (sample numbers)</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Light panel on dark canvas */}
        <div className="pb-3">
          <Section tone="panel">
            <SectionHeading
              eyebrow={<Eyebrow>Tokens</Eyebrow>}
              title="Colour"
              lead="Navy for ground and text, vibrant green for actions and positive status. Every text pair is contrast-tested in CI."
            />
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {swatches.map(([name, cls]) => (
                <div key={name} className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className={`${cls} h-16`} />
                  <p className="px-3 py-2 font-mono text-xs">{name}</p>
                </div>
              ))}
            </div>

            <Separator className="my-12" />

            <SectionHeading eyebrow={<Eyebrow>Tokens</Eyebrow>} title="Type scale" />
            <div className="mt-8 space-y-5">
              <p className="text-display font-heading font-semibold">Display 42→72</p>
              <p className="text-h1 font-heading font-semibold">Heading 1 34→56</p>
              <p className="text-h2 font-heading font-semibold">Heading 2 28→44</p>
              <p className="text-h3 font-heading font-semibold">Heading 3 19→22</p>
              <p className="text-lead text-muted-foreground">Lead 17→19. Each listing is checked against its official source.</p>
              <p>Body 16. Inter for interface and reading text, Sora for headings, Geist Mono for labels.</p>
              <p className="eyebrow">Eyebrow · mono label</p>
              <p className="text-stat font-semibold tabular">GHS 99</p>
            </div>

            <Separator className="my-12" />

            <SectionHeading eyebrow={<Eyebrow>Components</Eyebrow>} title="Buttons" />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button>Get matched <ArrowRight data-icon="inline-end" /></Button>
              <Button variant="contrast">Upgrade to Pro</Button>
              <Button variant="outline">Save</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Remove</Button>
              <Button variant="link">Official source <ExternalLink data-icon="inline-end" /></Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" variant="outline" aria-label="Save"><Bookmark /></Button>
              <Button disabled>Disabled</Button>
            </div>

            <Separator className="my-12" />

            <SectionHeading eyebrow={<Eyebrow>Components</Eyebrow>} title="Status" lead="Verification and expiration are separate. Colour always comes with text and an icon." />
            <div className="mt-8 flex flex-wrap gap-2">
              <VerificationPill status="verified" verifiedAt={new Date("2026-12-20T10:00:00Z")} />
              <VerificationPill status="partially_verified" />
              <VerificationPill status="needs_reverification" />
              <ExpirationPill status="open" deadlineLabel="closes 20 Jan" />
              <ExpirationPill status="closing_soon" deadlineLabel="6 days left" />
              <ExpirationPill status="expired" />
              <ExpirationPill status="unknown" />
              <Badge variant="info">Pro</Badge>
              <Badge variant="neutral">Grant</Badge>
            </div>
            <p className="mt-4 text-sm">Funding amount: <NotConfirmed /></p>

            <Separator className="my-12" />

            <SectionHeading eyebrow={<Eyebrow>Patterns</Eyebrow>} title="Opportunity card" />
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <Card className="rounded-3xl shadow-card">
                <CardHeader>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="neutral">Grant</Badge>
                    <ExpirationPill status="closing_soon" deadlineLabel="12 days left" />
                  </div>
                  <CardTitle className="mt-2 text-h3">Sample Youth Innovation Grant</CardTitle>
                  <CardDescription>Sample funder · Ghana and ECOWAS</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 text-sm">
                  <div><p className="text-muted-foreground">Amount</p><p className="font-medium tabular">Up to GHS 50,000</p></div>
                  <div><p className="text-muted-foreground">Equity</p><p className="font-medium">None</p></div>
                </CardContent>
                <CardFooter className="justify-between border-t bg-muted/50 py-3">
                  <VerificationPill status="verified" verifiedAt={new Date("2026-12-20T10:00:00Z")} />
                  <Button size="sm" variant="outline"><Bookmark data-icon="inline-start" /> Save</Button>
                </CardFooter>
              </Card>

              <Card className="rounded-3xl shadow-card">
                <CardHeader>
                  <CardTitle className="text-h3">Form fields</CardTitle>
                  <CardDescription>Labels are always visible; errors are announced.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="demo-email">Email</Label>
                    <Input id="demo-email" type="email" placeholder="you@startup.com" className="h-11 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="demo-err">Website</Label>
                    <Input id="demo-err" aria-invalid aria-describedby="demo-err-msg" defaultValue="not a url" className="h-11 rounded-xl" />
                    <p id="demo-err-msg" className="text-sm text-critical">Enter a full address, like yourstartup.com</p>
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Separator className="my-12" />

            <SectionHeading eyebrow={<Eyebrow>Components</Eyebrow>} title="Overlays and disclosure" />
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Dialog>
                <DialogTrigger asChild><Button variant="outline">Open dialog</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>You have used your 5 free matches</DialogTitle>
                    <DialogDescription>Your free matches reset on 1 January. Pro gives you every match with reasons.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter><Button variant="contrast">See Pro</Button></DialogFooter>
                </DialogContent>
              </Dialog>
              <Sheet>
                <SheetTrigger asChild><Button variant="outline">Open sheet</Button></SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                    <SheetDescription>On phones, filters open in a sheet.</SheetDescription>
                  </SheetHeader>
                </SheetContent>
              </Sheet>
              <Tooltip>
                <TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label="What is rolling?"><Info /></Button></TooltipTrigger>
                <TooltipContent>Rolling: applications are reviewed as they arrive.</TooltipContent>
              </Tooltip>
              <ToastDemo />
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <Tabs defaultValue="monthly">
                <TabsList>
                  <TabsTrigger value="monthly">Monthly</TabsTrigger>
                  <TabsTrigger value="yearly">Yearly · 2 months free</TabsTrigger>
                </TabsList>
                <TabsContent value="monthly" className="pt-4 text-stat font-semibold tabular">GHS 99<span className="text-base font-normal text-muted-foreground"> /month</span></TabsContent>
                <TabsContent value="yearly" className="pt-4 text-stat font-semibold tabular">GHS 990<span className="text-base font-normal text-muted-foreground"> /year</span></TabsContent>
              </Tabs>
              <Accordion type="single" collapsible>
                <AccordionItem value="a">
                  <AccordionTrigger>Where does the opportunity information come from?</AccordionTrigger>
                  <AccordionContent>From each funder&apos;s official page. Our team checks the key details before a listing is marked verified.</AccordionContent>
                </AccordionItem>
                <AccordionItem value="b">
                  <AccordionTrigger>Do you take a cut of what I win?</AccordionTrigger>
                  <AccordionContent>No. We earn from Pro subscriptions only.</AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </Section>
        </div>

        <Section tone="dark">
          <div className="flex flex-wrap items-center gap-6">
            <Logo />
            <Logo compact />
            <p className="text-sm text-muted-foreground">Placeholder logo, to be replaced once the brand identity is final.</p>
          </div>
        </Section>
      </main>
    </div>
  );
}
