# Install exact upstream GPL-3 source through Git, not GitHub contents API.
pin <- "75253cd0c9e68410e6e721a6d3a0419a1d7e358f"
src <- tempfile("cellchat-source-")
dir.create(src)
git <- function(args, capture=FALSE) {
 out <- system2("git",args,stdout=if(capture) TRUE else "",stderr=if(capture) TRUE else "")
 if(capture) {if(!is.null(attr(out,"status"))) stop(paste(out,collapse="\n"));return(out)}
 if(!identical(as.integer(out),0L)) stop("Git command failed")
}
git(c("-C",shQuote(src),"init","-q"))
git(c("-C",shQuote(src),"fetch","--depth=1","https://github.com/jinworks/CellChat.git",pin))
git(c("-C",shQuote(src),"checkout","--detach","FETCH_HEAD"))
stopifnot(identical(trimws(git(c("-C",shQuote(src),"rev-parse","HEAD"),TRUE)),pin))
desc <- file.path(src,"DESCRIPTION")
d <- read.dcf(desc)
stopifnot(d[1,"Package"]=="CellChat")
# Keep an explicit receipt of the verified source commit in installed metadata.
d <- cbind(d,CellSurfUpstreamSha=pin)
write.dcf(d,file=desc)
if (!requireNamespace("BiocManager",quietly=TRUE)) install.packages("BiocManager",repos="https://cloud.r-project.org")
fields <- intersect(c("Depends","Imports","LinkingTo"),colnames(d))
deps <- trimws(gsub("\\s*\\([^()]*\\)","",unlist(strsplit(paste(d[1,fields],collapse=","),","))))
deps <- unique(c(setdiff(deps,c("R","")), "jsonlite","digest"))
missing <- deps[!vapply(deps,requireNamespace,logical(1),quietly=TRUE)]
if(length(missing)) BiocManager::install(missing,ask=FALSE,update=FALSE,Ncpus=2)
stopifnot(all(vapply(deps,requireNamespace,logical(1),quietly=TRUE)))
status <- system2(file.path(R.home("bin"),"R"),c("CMD","INSTALL",shQuote(src)))
if(status!=0) stop("CellChat source installation failed")
stopifnot(requireNamespace("CellChat",quietly=TRUE),identical(packageDescription("CellChat")$CellSurfUpstreamSha,pin))
unlink(src,recursive=TRUE)
