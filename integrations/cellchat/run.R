# Run upstream CellChat; no substitute scoring or synthetic output.
args <- commandArgs(trailingOnly=TRUE)
if (length(args) != 2L) stop("Usage: Rscript run.R input.json output.json")
suppressPackageStartupMessages(library(CellChat))
suppressPackageStartupMessages(library(jsonlite))
req <- fromJSON(args[1], simplifyVector=FALSE)
if (!req$species %in% c("human","mouse")) stop("Unsupported species")
if (!is.numeric(req$minCells) || length(req$minCells)!=1 || req$minCells<10 || req$minCells>100 || req$minCells%%1!=0) stop("Invalid minimum cells")
genes <- unlist(req$genes); cells <- unlist(req$cells); groups <- unlist(req$groups)
if (length(genes)<2 || length(cells)<20 || length(genes)>20000 || length(cells)>10000 || length(genes)*length(cells)>2000000) stop("Input dimensions outside supported bounds")
if (anyDuplicated(genes) || anyDuplicated(cells) || any(!nzchar(genes)) || any(!nzchar(cells)) || any(!nzchar(groups)) || length(groups)!=length(cells)) stop("Invalid identifiers")
if (length(unique(groups))<2 || length(unique(groups))>50 || any(table(groups)<req$minCells)) stop("Require 2–50 groups, each meeting minimum cells")
if (length(req$expression)!=length(genes) || any(lengths(req$expression)!=length(cells))) stop("Matrix dimensions mismatch")
if (!all(vapply(req$expression,function(x) all(vapply(x,is.numeric,logical(1))),logical(1)))) stop("Expression must be numeric")
mat <- matrix(unlist(req$expression), nrow=length(genes), byrow=TRUE, dimnames=list(genes,cells))
if (any(!is.finite(mat)) || any(mat<0) || max(mat)==0) stop("Nonnegative finite normalized expression required")
meta <- data.frame(group=groups,row.names=cells)
future::plan("sequential")
set.seed(2026)
cc <- createCellChat(object=mat,meta=meta,group.by="group")
cc@DB <- if (req$species=="human") CellChatDB.human else CellChatDB.mouse
cc <- subsetData(cc)
if (nrow(cc@data.signaling)==0) stop("No signaling genes overlap CellChatDB")
 # Use upstream standard Wilcoxon; the optional presto accelerator is not required.
cc <- identifyOverExpressedGenes(cc, do.fast=FALSE)
cc <- identifyOverExpressedInteractions(cc)
cc <- computeCommunProb(cc,type="triMean",raw.use=TRUE,nboot=100,seed.use=2026)
cc <- filterCommunication(cc,min.cells=req$minCells)
if (any(cc@net$prob > 0 & cc@net$pval < 0.05, na.rm=TRUE)) {
 cc <- computeCommunProbPathway(cc)
 cc <- aggregateNet(cc)
 edges <- subsetCommunication(cc,thresh=0.05)
 pathways <- aggregate(cbind(prob,pval)~source+target+pathway_name,edges,FUN=sum)
 # CellChat pathway probability sums significant constituent probabilities;
 # the mean constituent p-value is descriptive, not a pathway significance test.
 means <- aggregate(pval~source+target+pathway_name,edges,FUN=mean)
 pathways <- merge(pathways[,c("source","target","pathway_name","prob")],means,by=c("source","target","pathway_name"))
} else {
 edges <- data.frame()
 pathways <- data.frame()
}
select_cols <- function(x,cols) {
 if (nrow(x)==0) return(list())
 if (!all(cols %in% names(x))) stop("Unexpected upstream CellChat output schema")
 x <- x[,cols,drop=FALSE]
 for (col in names(x)) if (is.factor(x[[col]])) x[[col]] <- as.character(x[[col]])
 x
}
receipt <- list(schema="cellsurf-cellchat-v1",species=req$species,engine="CellChat",version=as.character(packageVersion("CellChat")),remoteSha=if(!is.null(packageDescription("CellChat")$CellSurfUpstreamSha)) packageDescription("CellChat")$CellSurfUpstreamSha else packageDescription("CellChat")$RemoteSha,seed=2026,nboot=100,minCells=req$minCells,genes=length(genes),cells=length(cells),groups=setNames(as.list(as.integer(table(groups))),names(table(groups))),inputSha256=digest::digest(file=args[1],algo="sha256",serialize=FALSE),normalization="User-supplied normalized nonnegative expression; not independently verified",edges=select_cols(edges,c("source","target","ligand","receptor","interaction_name","pathway_name","prob","pval")),pathways=select_cols(pathways,c("source","target","pathway_name","prob","pval")))
write_json(receipt,args[2],auto_unbox=TRUE,dataframe="rows",digits=NA,na="null")
