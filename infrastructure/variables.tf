
variable "container_name" {
  description = "Name of the demo container"
  type        = string
  default     = "booknest-terraform-demo"
}

variable "external_port" {
  description = "External port for Nginx"
  type        = number
  default     = 8080
}
