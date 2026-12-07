
terraform {
  required_version = ">= 1.5.0"
}

resource "terraform_data" "nginx_demo" {
  input = {
    container_name = var.container_name
    external_port  = var.external_port
  }

  triggers_replace = [
    var.container_name,
    tostring(var.external_port)
  ]

  provisioner "local-exec" {
    command = "docker pull nginx:alpine"
  }

  provisioner "local-exec" {
    command = "docker run -d --name ${var.container_name} -p ${var.external_port}:80 --restart unless-stopped nginx:alpine"
  }

  provisioner "local-exec" {
    when    = destroy
    command = "docker rm -f ${self.input.container_name}"
  }
}
