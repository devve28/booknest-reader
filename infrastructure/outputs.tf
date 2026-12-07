
output "container_name" {
  description = "Created Docker container"
  value       = terraform_data.nginx_demo.output.container_name
}

output "website_url" {
  description = "Nginx web address"
  value       = "http://localhost:${var.external_port}"
}
