# Build stage
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache gcc musl-dev

# Download Go modules
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o nexus-control-plane .

# Runtime stage
FROM alpine:3.19

RUN apk --no-cache add ca-certificates docker-cli

WORKDIR /app

COPY --from=builder /app/nexus-control-plane .

EXPOSE 8080

CMD ["./nexus-control-plane"]
