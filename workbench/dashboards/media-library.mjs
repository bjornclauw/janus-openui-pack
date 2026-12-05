export default {
  id: "media-library",
  name: "Media Library",
  description: "Shared photo library: album header, filters, gallery, collections, recent uploads and preview.",
  program: `root = Stack([
  headerCard,
  bannerCard,
  galleryCard,
  albumsCard,
  uploadsCard,
  detailsCard,
  previewModal
])
headerCard = Card([
  CardHeader("Harbour Light — autumn field trip", "Shared vault album · 284 photos · updated Dec 4 by Robin"),
  Stack([albumCount, albumShared], "row", "s"),
  Stack([headerActions, headerStar], "row", "s")
])
albumCount = Tag("284 photos", null, "sm", "info")
albumShared = Tag("Shared with the crew", null, "sm", "success")
headerActions = Buttons([uploadButton, shareButton], "row")
uploadButton = Button("Upload photos", null, "primary")
shareButton = Button("Share album", null, "secondary")
headerStar = IconButton("Favorite", Icon("star", "shapes"), null, "secondary", "medium", "circle")
bannerCard = Card([
  CardHeader("Featured — golden hour at the lighthouse", "Editors pick · Dec 5 · most favorited this week"),
  Stack([heroBanner, heroCaption], "column", "s")
])
heroBanner = ImageTextLarge("https://picsum.photos/seed/harbour-hero/960/360", "Lighthouse at golden hour", "Golden hour at the lighthouse", "Mara shot this on the last evening walk · 24 favorites", true)
heroCaption = BoldText(null, "Why this leads the album", "Warm light, calm water, the whole crew in one frame", "text", "md")
galleryCard = Card([
  CardHeader("Gallery — lighthouse point", "Filter by tag, then tap any photo for preview and actions"),
  Stack([filterAll, filterCoast, filterSunsets], "row", "s"),
  galleryGrid,
  galleryNote,
  Separator()
])
filterAll = Tag("All", null, "sm", "info")
filterCoast = Tag("Coast", null, "sm", "neutral")
filterSunsets = Tag("Sunsets", null, "sm", "warning")
galleryGrid = ImageGallery([{ src: "https://picsum.photos/seed/harbour-1/400/300", alt: "Fog over the point", details: "Mara · Dec 4 · favorite" }, { src: "https://picsum.photos/seed/harbour-2/400/300", alt: "Gulls above the pier", details: "Theo · Dec 3" }, { src: "https://picsum.photos/seed/harbour-3/400/300", alt: "Low tide rock pools", details: "Robin · Dec 3" }, { src: "https://picsum.photos/seed/harbour-4/400/300", alt: "Lantern room close-up", details: "Mara · Dec 2" }, { src: "https://picsum.photos/seed/harbour-5/400/300", alt: "Evening ferry crossing", details: "Theo · Dec 2" }, { src: "https://picsum.photos/seed/harbour-6/400/300", alt: "Dune grass in the wind", details: "Robin · Dec 1" }])
galleryNote = TextContent("Showing 6 of 284 · sorted newest first · filters apply in the app.")
albumsCard = Card([
  CardHeader("Albums and collections", "Three collections in this vault · tap a card to open it"),
  albumBlock
])
albumBlock = VisualCardBlock([albumMornings, albumCliffs, albumNights], "grid", true)
albumMornings = VisualCardItem(albumMorningsBody, "harbour-mornings", "https://picsum.photos/seed/album-mornings/480/320", Tag("Shared", null, "sm", "success"), "Fishing boats at dawn")
albumMorningsBody = BoldText(null, "Harbour mornings", "48 photos · Theo curates", "text", "md")
albumCliffs = VisualCardItem(albumCliffsBody, "cliff-walks", "https://picsum.photos/seed/album-cliffs/480/320", Tag("New", null, "sm", "info"), "Cliff path above the bay")
albumCliffsBody = BoldText(null, "Cliff walks", "112 photos · Robin curates", "text", "md")
albumNights = VisualCardItem(albumNightsBody, "night-tides", "https://picsum.photos/seed/album-nights/480/320", Tag("Archived", null, "sm", "neutral"), "Moonlit water at high tide")
albumNightsBody = BoldText(null, "Night tides", "36 photos · Mara curates", "text", "md")
uploadsCard = Card([
  CardHeader("Recent uploads", "Swipe through the newest arrivals from the crew"),
  uploadsCarousel
])
uploadsCarousel = Carousel([[uploadOne], [uploadTwo], [uploadThree]], "card")
uploadOne = Image("https://picsum.photos/seed/upload-gulls/480/300", "Gulls above the pier — Theo, Dec 4")
uploadTwo = ImageBlock("https://picsum.photos/seed/upload-tide/480/300", "Low tide rock pools — Robin, Dec 4")
uploadThree = Image("https://picsum.photos/seed/upload-ferry/480/300", "Evening ferry crossing — Mara, Dec 3")
detailsCard = Card([
  CardHeader("Photo details", "Selected: fog rolling over the point"),
  Stack([photoOwner, photoLead], "row", "m"),
  detailImage,
  Separator(),
  detailMeta,
  detailNote
])
photoOwner = ImageText("https://picsum.photos/seed/mara-avatar/96/96", "Mara Chen", "Mara Chen", "Photographer · uploaded Dec 4", true, "horizontal", 48)
photoLead = Text(null, "Fog over the point", "24 favorites · cover candidate", "text", "sm")
detailImage = Image("https://picsum.photos/seed/harbour-1/800/400", "Fog rolling over lighthouse point")
detailMeta = EntityList([{ left: "Camera", right: "35mm · f/8 · 1/250s", rightVariant: "text" }, { left: "Album", right: "Cliff walks", rightVariant: "text" }, { left: "License", right: "Crew use", rightVariant: "text" }], "default", { left: "Field", right: "Value", rightVariant: "text" })
detailNote = TextContent("Mara flagged this as the album cover candidate. Keep the original; exports are resized for the note.")
previewModal = Modal("Fog over the point — preview", false, [previewImage, previewNote, previewActions], "md")
previewImage = ImageBlock("https://picsum.photos/seed/harbour-1/800/400", "Fog rolling over lighthouse point, full preview")
previewNote = TextContent("Preview with actions. Opening the modal, setting the cover and downloads run in the app.")
previewActions = Buttons([coverButton, downloadButton, deleteButton], "row")
coverButton = Button("Set as cover", null, "primary")
downloadButton = Button("Download", null, "secondary")
deleteButton = Button("Delete", null, "primary", "destructive")`
};
