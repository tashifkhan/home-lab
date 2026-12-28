import { useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  ArrowRightIcon,
  BellIcon,
  CheckIcon,
  ChevronDownIcon,
  CloudIcon,
  CopyIcon,
  DownloadIcon,
  HeartIcon,
  InfoIcon,
  MoreVerticalIcon,
  PaletteIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  Share2Icon,
  StarIcon,
  TrashIcon,
} from "lucide-react"
import { AppShell } from "@/components/app/app-shell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Chip } from "@/components/ui/chip"
import { Checkbox } from "@/components/ui/checkbox"
import { Fab, ExtendedFab, FabMenu, FabMenuTrigger } from "@/components/ui/fab"
import {
  LoadingIndicator,
  MiniLoader,
  LinearProgress,
  LoadingState,
} from "@/components/ui/loading-indicator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { SearchBar } from "@/components/ui/search-bar"
import { SegmentedButton } from "@/components/ui/segmented-button"
import { Slider } from "@/components/ui/slider"
import { SplitButton } from "@/components/ui/split-button"
import { Switch } from "@/components/ui/switch"
import { TextField } from "@/components/ui/text-field"
import { Toolbar, FloatingToolbar } from "@/components/ui/toolbar"
import { Carousel, CarouselItem } from "@/components/ui/carousel"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { M3DatePicker, M3TimePicker } from "@/components/ui/m3-pickers"

export const Route = createFileRoute("/components")({
  head: () => ({ meta: [{ title: "Components · arr.tashif.codes" }] }),
  component: ComponentsPage,
})

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card className="gap-4 rounded-[var(--shape-xl)] border-0 bg-[var(--md-surface-container-low)] p-5 shadow-none">
      <CardHeader className="gap-1 p-0">
        <CardTitle className="text-lg font-semibold tracking-[-0.01em]">{title}</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 p-0">{children}</CardContent>
    </Card>
  )
}

function ComponentsPage() {
  const [chipFilter, setChipFilter] = useState(true)
  const [search, setSearch] = useState("")
  const [segmented, setSegmented] = useState<"day" | "week" | "month">("week")
  const [radio, setRadio] = useState("one")
  const [checked, setChecked] = useState(true)
  const [switched, setSwitched] = useState(true)
  const [slider, setSlider] = useState([40])
  const [fabOpen, setFabOpen] = useState(false)
  const [tab, setTab] = useState("overview")
  const [selectValue, setSelectValue] = useState("one")
  const [outlined, setOutlined] = useState("")
  const [filled, setFilled] = useState("")

  return (
    <AppShell>
      <section className="px-1 pb-5 pt-1 md:pt-4">
        <h1 className="m3-display text-[clamp(1.75rem,6vw,2.25rem)] font-extrabold tracking-[-0.035em]">
          Material components
        </h1>
        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Material 3 components styled with shadcn/ui primitives and Base UI, driven by the active color theme, mode
          and shape scale. Components follow the list on m3.material.io/components.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Buttons" description="Filled, elevated, tonal, outlined and text buttons.">
          <Button variant="filled">Filled</Button>
          <Button variant="elevated">Elevated</Button>
          <Button variant="tonal">Tonal</Button>
          <Button variant="outlined">Outlined</Button>
          <Button variant="text">Text</Button>
          <Button variant="danger">
            <TrashIcon />
            Danger
          </Button>
          <Button variant="filled" size="icon" aria-label="Add">
            <PlusIcon />
          </Button>
          <Tooltip>
            <TooltipTrigger render={<Button variant="outlined" size="icon" aria-label="Edit" />}>
              <PencilIcon />
            </TooltipTrigger>
            <TooltipContent>Tooltip on icon button</TooltipContent>
          </Tooltip>
          <SplitButton
            label="Refresh"
            icon={<RefreshCwIcon />}
            onClick={() => toast.success("Refreshed")}
            menuLabel="More refresh options"
            actions={[
              { label: "Refresh now", icon: <RefreshCwIcon />, onClick: () => toast.success("Refreshed") },
              { label: "Copy link", icon: <CopyIcon />, onClick: () => toast("Link copied") },
            ]}
          />
        </Section>

        <Section title="Floating action buttons" description="FAB, extended FAB and FAB menu.">
          <Fab
            className="!static"
            icon={<PencilIcon />}
            label="Compose demo"
            onClick={() => toast("FAB pressed")}
          />
          <ExtendedFab icon={<PlusIcon />} onClick={() => toast("Extended FAB pressed")}>
            New item
          </ExtendedFab>
          <div className="flex items-center gap-2">
            <FabMenuTrigger
              className="!static"
              open={fabOpen}
              onClick={() => setFabOpen((value) => !value)}
            />
            <FabMenu
              className="!static"
              open={fabOpen}
              actions={[
                { label: "Upload", icon: <DownloadIcon />, onClick: () => setFabOpen(false) },
                { label: "Share", icon: <Share2Icon />, onClick: () => setFabOpen(false) },
                { label: "Favorite", icon: <StarIcon />, onClick: () => setFabOpen(false) },
              ]}
            />
          </div>
        </Section>

        <Section title="Chips" description="Assist, filter, input and suggestion chips.">
          <Chip icon={<CloudIcon />} onClick={() => toast("Assist chip")}>
            Assist
          </Chip>
          <Chip variant="filter" selected={chipFilter} onClick={() => setChipFilter((value) => !value)}>
            Filter
          </Chip>
          <Chip variant="input" onClick={() => setChipFilter(true)}>
            Input chip
          </Chip>
          <Chip variant="suggestion" icon={<PaletteIcon />}>
            Suggestion
          </Chip>
        </Section>

        <Section title="Badges" description="Badges show counts or status on items.">
          <Badge className="h-6 rounded-full px-2.5">12</Badge>
          <Badge variant="secondary" className="h-6 rounded-full px-2.5">
            Tonal
          </Badge>
          <Badge variant="outline" className="h-6 rounded-full px-2.5">
            Outlined
          </Badge>
          <span className="relative inline-flex size-10 items-center justify-center rounded-full bg-secondary">
            <BellIcon className="size-5" />
            <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-destructive text-[9px] font-bold text-white">
              3
            </span>
          </span>
        </Section>

        <Section title="Segmented button" description="Choose one option from a set.">
          <div className="w-full max-w-[360px]">
            <SegmentedButton
              ariaLabel="Demo range"
              value={segmented}
              onChange={setSegmented}
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
              ]}
            />
          </div>
        </Section>

        <Section title="Search" description="Material search bar with clear action.">
          <SearchBar
            value={search}
            onValueChange={setSearch}
            placeholder="Search components"
            aria-label="Search components demo"
            className="max-w-[340px] bg-[var(--md-surface-container-high)]"
            trailing={<SearchIcon className="size-4 text-muted-foreground" />}
          />
        </Section>

        <Section title="Text fields" description="Outlined and filled fields with floating labels.">
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <TextField
              id="demo-outlined"
              label="Outlined field"
              value={outlined}
              onChange={(event) => setOutlined(event.target.value)}
            />
            <TextField
              id="demo-filled"
              label="Filled field"
              variant="filled"
              value={filled}
              onChange={(event) => setFilled(event.target.value)}
            />
          </div>
        </Section>

        <Section title="Selection controls" description="Checkbox, radio, switch and slider.">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={checked} onCheckedChange={(value) => setChecked(Boolean(value))} />
            Checkbox
          </label>
          <RadioGroup value={radio} onValueChange={(value) => setRadio(String(value))} className="flex gap-4">
            {["one", "two", "three"].map((value) => (
              <label key={value} className="flex items-center gap-2 text-sm capitalize">
                <RadioGroupItem value={value} />
                {value}
              </label>
            ))}
          </RadioGroup>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={switched} onCheckedChange={setSwitched} />
            Switch
          </label>
          <div className="w-full max-w-[240px]">
            <Slider value={slider} onValueChange={(value) => setSlider(Array.isArray(value) ? value.map(Number) : [Number(value)])} />
          </div>
        </Section>

        <Section title="Tabs" description="Tabs organize content across views.">
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList variant="line" className="h-10 gap-2 rounded-none border-b border-[var(--md-outline-variant)] p-0">
              <TabsTrigger value="overview" className="h-10 flex-none rounded-t-lg px-4">
                Overview
              </TabsTrigger>
              <TabsTrigger value="details" className="h-10 flex-none rounded-t-lg px-4">
                Details
              </TabsTrigger>
              <TabsTrigger value="activity" className="h-10 flex-none rounded-t-lg px-4">
                Activity
              </TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="pt-2 text-sm text-muted-foreground">
              Overview panel content.
            </TabsContent>
            <TabsContent value="details" className="pt-2 text-sm text-muted-foreground">
              Details panel content.
            </TabsContent>
            <TabsContent value="activity" className="pt-2 text-sm text-muted-foreground">
              Activity panel content.
            </TabsContent>
          </Tabs>
        </Section>

        <Section title="Menus and select" description="Dropdown menu and outlined select.">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outlined" />}>
              Open menu
              <ChevronDownIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-44">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem>
                <CopyIcon />
                Copy
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Share2Icon />
                Share
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">
                <TrashIcon />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Select value={selectValue} onValueChange={(value) => setSelectValue(String(value))}>
            <SelectTrigger className="h-10 rounded-[var(--shape-xs)] border-[var(--md-outline)] px-3">
              <SelectValue>
                {(current) =>
                  ({ one: "Option one", two: "Option two", three: "Option three" })[
                    String(current)
                  ] ?? "Select"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="one">Option one</SelectItem>
              <SelectItem value="two">Option two</SelectItem>
              <SelectItem value="three">Option three</SelectItem>
            </SelectContent>
          </Select>
          <Tooltip>
            <TooltipTrigger render={<Button variant="text" size="icon" aria-label="Info" />}>
              <InfoIcon />
            </TooltipTrigger>
            <TooltipContent>Tooltip</TooltipContent>
          </Tooltip>
        </Section>

        <Section title="Dialogs and sheets" description="Material dialogs, bottom sheets and side sheets.">
          <Dialog>
            <DialogTrigger render={<Button variant="tonal" />}>Dialog</DialogTrigger>
            <DialogContent className="rounded-[var(--shape-xl-inc)] border-0 bg-[var(--md-surface-container-high)] sm:max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-xl font-semibold">Dialog title</DialogTitle>
                <DialogDescription>Material dialog body content.</DialogDescription>
              </DialogHeader>
              <div className="flex justify-end gap-2">
                <Button variant="text">Cancel</Button>
                <Button variant="filled">Confirm</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger render={<Button variant="tonal" />}>Bottom sheet</SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-[var(--shape-xl)] border-0 bg-[var(--md-surface-container-high)] pb-[calc(1rem+var(--safe-bottom))]">
              <SheetHeader>
                <SheetTitle className="text-lg font-semibold">Bottom sheet</SheetTitle>
                <SheetDescription>Content anchored to the bottom edge.</SheetDescription>
              </SheetHeader>
              <div className="px-4 pb-2 text-sm text-muted-foreground">Sheet body content.</div>
            </SheetContent>
          </Sheet>
          <Sheet>
            <SheetTrigger render={<Button variant="tonal" />}>Side sheet</SheetTrigger>
            <SheetContent side="right" className="border-0 bg-[var(--md-surface-container-high)]">
              <SheetHeader>
                <SheetTitle className="text-lg font-semibold">Side sheet</SheetTitle>
                <SheetDescription>Secondary content anchored to the side.</SheetDescription>
              </SheetHeader>
              <div className="px-4 text-sm text-muted-foreground">Side sheet body content.</div>
            </SheetContent>
          </Sheet>
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="danger" />}>Alert dialog</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction>Continue</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Section>

        <Section title="Loading and progress" description="Expressive loading indicator and progress bars.">
          <LoadingIndicator size="sm" />
          <LoadingIndicator size="md" />
          <LoadingIndicator size="lg" />
          <MiniLoader className="size-6 [&_.m3-loader__shape]:size-5" />
          <Spinner className="size-5" />
          <div className="w-full max-w-[240px] space-y-3">
            <LinearProgress />
            <LinearProgress indeterminate={false} value={62} />
          </div>
        </Section>

        <Section title="Snackbar" description="Short updates at the bottom of the screen.">
          <Button variant="tonal" onClick={() => toast.success("Snackbar message")}>
            Show snackbar
          </Button>
          <Button variant="outlined" onClick={() => toast.error("Something went wrong")}>
            Error snackbar
          </Button>
        </Section>

        <Section title="Date and time pickers" description="Pick a date or a time.">
          <M3DatePicker />
          <M3TimePicker />
        </Section>

        <Section title="Carousel" description="Horizontally scrolling cards.">
          <Carousel ariaLabel="Demo carousel" className="w-full">
            {["One", "Two", "Three", "Four"].map((item) => (
              <CarouselItem key={item} className="w-40">
                <Card className="h-28 items-center justify-center rounded-[var(--shape-xl)] border-0 bg-[var(--md-surface-container)] shadow-none">
                  <span className="text-lg font-semibold">{item}</span>
                </Card>
              </CarouselItem>
            ))}
          </Carousel>
        </Section>

        <Section title="Toolbars" description="Standard and floating toolbars.">
          <Toolbar className="w-full">
            <Button variant="text" size="icon-sm" aria-label="Back">
              <ArrowRightIcon className="rotate-180" />
            </Button>
            <span className="text-sm font-semibold">Toolbar</span>
            <div className="ml-auto flex gap-1">
              <Button variant="text" size="icon-sm" aria-label="Favorite">
                <HeartIcon />
              </Button>
              <Button variant="text" size="icon-sm" aria-label="More">
                <MoreVerticalIcon />
              </Button>
            </div>
          </Toolbar>
          <FloatingToolbar className="w-full justify-center">
            <Button variant="tonal" size="sm">
              <CheckIcon />
              Done
            </Button>
            <Button variant="text" size="sm">
              Edit
            </Button>
            <Button variant="text" size="icon-sm" aria-label="More">
              <MoreVerticalIcon />
            </Button>
          </FloatingToolbar>
        </Section>

        <Section title="Lists and dividers" description="Continuous vertical lists and dividers.">
          <div className="flex w-full flex-col gap-[3px]">
            {["Storage", "Media", "Management"].map((item, index) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-[var(--shape-xs)] bg-[var(--md-surface-container)] px-4 py-3 first:rounded-t-[var(--shape-lg-inc)] last:rounded-b-[var(--shape-lg-inc)]"
              >
                <span className="grid size-9 place-items-center rounded-full bg-secondary text-secondary-foreground">
                  {index === 0 ? <CloudIcon className="size-4" /> : index === 1 ? <StarIcon className="size-4" /> : <HeartIcon className="size-4" />}
                </span>
                <span className="text-sm font-semibold">{item}</span>
                <ChevronDownIcon className="ml-auto size-4 -rotate-90 text-muted-foreground" />
              </div>
            ))}
          </div>
          <Separator className="w-full" />
        </Section>

        <Section title="Loading state" description="In-page Material loading screen used while fetching.">
          <div className="w-full rounded-[var(--shape-xl)] bg-[var(--md-surface-container)]">
            <LoadingState title="Loading sample" subtitle="A Material loading state with expressive shape and linear progress." />
          </div>
        </Section>
      </div>
    </AppShell>
  )
}
